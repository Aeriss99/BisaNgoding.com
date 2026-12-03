import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawnSync, execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const contentDir = path.join(__dirname, '../content');
const tmpDir = path.join(__dirname, '../.tmp-java');

if (!fs.existsSync(tmpDir)) {
  fs.mkdirSync(tmpDir, { recursive: true });
}

const JDK17_JAVAC = 'javac';
const JDK17_JAVA = 'java';
const JDK21_JAVAC = fs.existsSync(
  '/usr/lib/jvm/java-21-openjdk-amd64/bin/javac'
)
  ? '/usr/lib/jvm/java-21-openjdk-amd64/bin/javac'
  : 'javac';
const JDK21_JAVA = fs.existsSync('/usr/lib/jvm/java-21-openjdk-amd64/bin/java')
  ? '/usr/lib/jvm/java-21-openjdk-amd64/bin/java'
  : 'java';

// Library Java (JUnit, Mockito, Logback, Lombok, H2, Jackson, Hibernate Validator): aturan sama dengan di browser.
const ATURAN_PUSTAKA = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/lib/javaPustaka.json'), 'utf-8')).aturan;
function classpathPustaka(code) {
  const jar = [];
  for (const a of ATURAN_PUSTAKA) {
    if (!new RegExp(a.pola).test(code)) continue;
    for (const j of a.jar) if (!jar.includes(j)) jar.push(j);
  }
  return jar.map((j) => path.join(__dirname, '../public/java-lib', j)).join(path.delimiter);
}

let errors = 0;
let report =
  '# Laporan Test Java\n\n| File | Kartu | Pesan Error |\n|---|---|---|\n';

function runJava(code, stdin, javaVersion, java8 = false) {
  const is21 = javaVersion === 21;
  const javacCmd = is21 ? JDK21_JAVAC : JDK17_JAVAC;
  const javaCmd = is21 ? JDK21_JAVA : JDK17_JAVA;

  // Find class name
  let className = 'Main';
  const classMatch = code.match(/public\s+class\s+(\w+)/);
  if (classMatch) {
    className = classMatch[1];
  }

  const runId = Math.random().toString(36).substring(7);
  const runDir = path.join(tmpDir, runId);
  fs.mkdirSync(runDir);

  const file = path.join(runDir, `${className}.java`);
  fs.writeFileSync(file, code);

  const cp = classpathPustaka(code);
  try {
    // Kartu praktik_java dijalankan di browser dengan compiler Java 8, jadi diperiksa dengan --release 8.
    // Kode yang memakai library selalu Java 8 (library di browser juga Java 8).
    execSync(`${javacCmd} ${java8 || cp ? '--release 8 -nowarn -encoding UTF-8 ' : ''}${cp ? `-cp "${cp}" ` : ''}${file}`, { stdio: 'pipe' });
  } catch (e) {
    return { success: false, error: e.stderr?.toString() || e.message };
  }

  let out;
  try {
    out = spawnSync(javaCmd, ['-Dstdout.encoding=UTF-8', '-Duser.language=en', '-Duser.country=US', '-cp', cp ? runDir + path.delimiter + cp : runDir, className], {
      input: stdin,
      // Folder kerja = folder kelas (seperti /files/ di browser), supaya file yang ditulis program (misalnya
      // .properties untuk ResourceBundle) ada di classpath dan tidak mengotori folder repo.
      cwd: runDir,
      timeout: cp ? 60000 : 15000,
      encoding: 'utf-8',
    });
  } catch (e) {
    return { success: false, error: e.message };
  }

  if (out.error) {
    return { success: false, error: out.error.message };
  }

  if (out.status !== 0) {
    return { success: false, error: out.stderr };
  }

  return { success: true, output: out.stdout };
}

function processLesson(lessonFile) {
  console.log("Testing:", lessonFile); const data = JSON.parse(fs.readFileSync(lessonFile, "utf8"));
  if (data.runnable === false) return; // Skip non-runnable lessons completely if marked

  const v = data.javaVersion || 17;

  data.cards.forEach((c, index) => {
    if (c.runnable === false) return;

    if (c.type === 'runnable' && c.code) {
      const res = runJava(c.code, c.input || '', v);
      if (!res.success) {
        errors++;
        report += `| ${data.id} | ${index} (runnable) | Kompilasi gagal: ${res.error.replace(/\n/g, '<br>')} |\n`;
      }
    }

    if (c.type === 'code_challenge' && c.solution) {
      for (let i = 0; i < c.tests.length; i++) {
        const t = c.tests[i];
        const res = runJava(c.solution, t.input, v);
        if (!res.success) {
          errors++;
          report += `| ${data.id} | ${index} (challenge) | Eksekusi test ${i + 1} gagal: ${res.error.replace(/\n/g, '<br>')} |\n`;
        } else if (res.output.trim() !== t.expectedOutput.trim()) {
          errors++;
          report += `| ${data.id} | ${index} (challenge) | Test ${i + 1} output beda. Harapan: ${t.expectedOutput.trim()} Aktual: ${res.output.trim()} |\n`;
        }
      }
    }

    // praktik_java: setiap jawaban harus jalan di Java 8 dan keluarannya sama persis dengan yang tertulis
    if (c.type === 'praktik_java') {
      const rapikan = (t) => t.replace(/\r\n?/g, '\n').split('\n').map((b) => b.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');
      c.langkah.forEach((l, li) => {
        const res = runJava(l.jawaban, l.input || '', v, true);
        if (!res.success) {
          errors++;
          report += `| ${data.id} | ${index} (praktik langkah ${li + 1}) | Jawaban gagal: ${res.error.replace(/\n/g, '<br>')} |\n`;
        } else if (rapikan(res.output) !== rapikan(l.keluaran)) {
          errors++;
          report += `| ${data.id} | ${index} (praktik langkah ${li + 1}) | Keluaran beda. Tertulis: ${l.keluaran} Aktual: ${res.output.trim()} |\n`;
        }
      });
    }

    // predict_output
    if (c.type === 'predict_output' && c.code) {
      const res = runJava(c.code, c.input || '', v);
      if (!res.success) {
        errors++;
        report += `| ${data.id} | ${index} (predict) | Eksekusi gagal: ${res.error.replace(/\n/g, '<br>')} |\n`;
      } else {
        const expectedOption = c.options[c.answer].trim();
        if (res.output.trim() !== expectedOption) {
          errors++;
          report += `| ${data.id} | ${index} (predict) | Output asli (${res.output.trim()}) tidak sama dengan jawaban benar (${expectedOption}) |\n`;
        }
      }
    }

    // reorder (if valid program)
    if (c.type === 'reorder' && c.lines) {
      const orderedLines = c.correctOrder.map((i) => c.lines[i]).join('\n');
      if (
        orderedLines.includes('public class') &&
        orderedLines.includes('main')
      ) {
        const res = runJava(orderedLines, '', v);
        if (!res.success) {
          errors++;
          report += `| ${data.id} | ${index} (reorder) | Kompilasi/Eksekusi gagal: ${res.error.replace(/\n/g, '<br>')} |\n`;
        }
      }
    }

    // fill_blank
    if (c.type === 'fill_blank' && c.code && c.answers) {
      let filled = c.code;
      c.answers.forEach((a) => {
        filled = filled.replace('___', a.split('|')[0]);
      });
      if (filled.includes('public class') && filled.includes('main')) {
        const res = runJava(filled, '', v);
        if (!res.success) {
          errors++;
          report += `| ${data.id} | ${index} (fill_blank) | Kompilasi/Eksekusi gagal: ${res.error.replace(/\n/g, '<br>')} |\n`;
        }
      }
    }
  });
}

function runAll() {
  const getModuleFolders = (dir) => {
    return fs.readdirSync(dir)
      .filter((f) => fs.statSync(path.join(dir, f)).isDirectory() && f.startsWith('module-'))
      .map(f => path.join(dir, f));
  };
  const folders = getModuleFolders(path.join(contentDir, 'java'));
  for (const folderPath of folders) {
    const files = fs
      .readdirSync(folderPath)
      .filter((f) => f.endsWith('.json'));
    for (const file of files) {
      if (file.includes('quiz') || file.includes('modules')) continue;
      processLesson(path.join(folderPath, file));
    }
  }

  const reportPath = path.join(__dirname, '../reports/java.md');
  const reportDir = path.dirname(reportPath);
  if (!fs.existsSync(reportDir)) fs.mkdirSync(reportDir, { recursive: true });
  fs.writeFileSync(reportPath, report);

  // cleanup tmp
  fs.rmSync(tmpDir, { recursive: true, force: true });

  if (errors > 0) {
    console.error(report.split('\n').filter((b) => b.startsWith('| ')).slice(2).join('\n').replace(/<br>/g, '\n').slice(0, 6000));
    console.error(`Ada ${errors} error di test Java!`);
    process.exit(1);
  } else {
    console.log('Test Java lolos.');
  }
}

runAll();
