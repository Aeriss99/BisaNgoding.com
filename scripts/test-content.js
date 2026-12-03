import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const contentDir = path.join(__dirname, '../content');

// Minimal validation based on schema requirements
const CardSchema = z.union([
  z.object({
    type: z.literal('skenario'),
    judul: z.string().min(1),
    peran: z.string().min(1),
    situasi: z.string().min(1),
    penutup: z.string().min(1),
    langkah: z
      .array(
        z.object({
          pertanyaan: z.string().min(1),
          pilihan: z
            .array(z.object({ teks: z.string().min(1), akibat: z.string().min(1), terbaik: z.boolean().optional() }).strict())
            .min(2)
            .refine((p) => p.filter((x) => x.terbaik).length === 1, 'tepat satu pilihan terbaik'),
        }).strict()
      )
      .min(1)
      .max(3),
  }).strict(),
  z.object({
    type: z.literal('panduan_laptop'),
    judul: z.string().min(1),
    pembuka: z.string().min(1),
    syarat: z.array(z.string().min(1)).min(1),
    langkah: z.array(z.object({ teks: z.string().min(1), kode: z.string().optional(), hasil: z.string().optional() }).strict()).min(2),
    penutup: z.string().min(1),
  }).strict(),
  z.object({
    type: z.literal('theory'),
    content: z.string(),
    image: z.object({ src: z.string(), alt: z.string() }).optional(),
  }),
  z.object({
    type: z.literal('runnable'),
    code: z.string(),
    predict: z
      .object({
        question: z.string(),
        options: z.array(z.string()),
        answer: z.number(),
      })
      .optional(),
    annotations: z
      .array(z.object({ line: z.number(), note: z.string() }))
      .optional(),
    explanation: z.string().optional(),
    tryThis: z
      .array(
        z.object({ task: z.string(), hint: z.string().nullable().optional() })
      )
      .optional(),
  }),
  z.object({
    type: z.literal('multiple_choice'),
    question: z.string(),
    options: z.array(z.string()),
    answer: z.number(),
    explanation: z.string(),
  }),
  z.object({
    type: z.literal('fill_blank'),
    code: z.string(),
    answers: z.array(z.string()),
  }),
  z.object({
    type: z.literal('code_challenge'),
    prompt: z.string(),
    starterCode: z.string(),
    steps: z.array(z.string()).optional(),
    skeleton: z.string().optional(),
    tests: z.array(z.object({ input: z.string(), expectedOutput: z.string() })),
    hints: z.array(z.string()),
    solution: z.string().optional(),
  }),
  z.object({ type: z.literal('summary'), points: z.array(z.string()) }),
  z.object({
    type: z.literal('reorder'),
    prompt: z.string(),
    lines: z.array(z.string()),
    correctOrder: z.array(z.number()),
  }),
  z.object({
    type: z.literal('predict_output'),
    code: z.string(),
    options: z.array(z.string()),
    answer: z.number(),
    explanation: z.string(),
  }),
  z.object({
    type: z.literal('understanding_check'),
    minCorrect: z.number(),
    questions: z.array(
      z.object({
        question: z.string(),
        code: z.string().optional(),
        options: z.array(z.string()),
        answer: z.number(),
        explanation: z.string(),
        remedial: z.string(),
      })
    ),
  }),
  z.object({
    type: z.literal('html_preview'),
    prompt: z.string(),
    html: z.string(),
  }),
  z.object({
    type: z.literal('praktik_java'),
    bahasa: z.enum(['typescript', 'nodejs', 'javascript', 'php', 'python']).optional(),
    html: z.string().optional(),
    judul: z.string(),
    pembuka: z.string(),
    penutup: z.string(),
    langkah: z
      .array(
        z.object({
          arahan: z.string(),
          kodeAwal: z.string().optional(),
          jawaban: z.string(),
          keluaran: z.string(),
          input: z.string().optional(),
          wajib: z.array(z.object({ pola: z.string(), pesan: z.string() })).optional(),
          otomatis: z.boolean().optional(),
          tantangan: z.boolean().optional(),
          benar: z.string().optional(),
          petunjuk: z.string(),
        }).strict()
      )
      .min(3),
  }).strict(),
  z.object({
    type: z.literal('praktik_terminal'),
    judul: z.string(),
    folder: z.string(),
    pembuka: z.string(),
    penutup: z.string(),
    bawaan: z.record(z.string(), z.string()).optional(),
    tantangan: z
      .object({ tugas: z.string(), perintah: z.string(), pola: z.array(z.string()), berhasil: z.string() })
      .strict()
      .optional(),
    langkah: z
      .array(
        z.object({
          arahan: z.string(),
          terima: z.array(z.string()).min(1),
          keluaran: z.string(),
          folderBaru: z.string().optional(),
          otomatis: z.boolean().optional(),
          tantangan: z.boolean().optional(),
          alternatif: z.array(z.object({ terima: z.array(z.string()), keluaran: z.string() }).strict()).optional(),
          benar: z.string().optional(),
          petunjuk: z.string(),
          salah: z
            .array(z.object({ terima: z.array(z.string()), keluaran: z.string().optional(), reaksi: z.string() }).strict())
            .optional(),
        }).strict()
      )
      .min(3),
  }).strict(),
  z.object({
    type: z.literal('html_css_preview'),
    prompt: z.string().optional(),
    html: z.string(),
    css: z.string(),
  }),
]);

const LessonSchema = z.object({
  id: z.string(),
  moduleId: z.string(),
  order: z.number(),
  title: z.string(),
  estimatedMinutes: z.number(),
  runnable: z.boolean().optional(),
  javaVersion: z.number().optional(),
  cards: z.array(CardSchema),
});

const QuizQuestionSchema = z.object({
  id: z.string(),
  question: z.string(),
  code: z.string().optional(),
  options: z.array(z.string()),
  answer: z.number(),
  explanation: z.string(),
});
const QuizSchema = z.array(QuizQuestionSchema);

async function run() {
  const javaModules = JSON.parse(
    fs.readFileSync(path.join(contentDir, 'java/modules.json'), 'utf8')
  );
  const jsModules = JSON.parse(
    fs.readFileSync(path.join(contentDir, 'javascript/modules.json'), 'utf8')
  );
  const modulesData = [...javaModules, ...jsModules];
  const moduleIds = new Set(modulesData.map((m) => m.id));
  let errors = 0;
  let skeletonCount = 0;
  let validCount = 0;

  let report = '# Laporan Test Konten\n\n';

  const allLessonIds = new Set();
  const allTitlesPerModule = {};

  const getModuleFolders = (dir) => {
    return fs.readdirSync(dir)
      .filter((f) => fs.statSync(path.join(dir, f)).isDirectory() && (f.startsWith('module-') || f.startsWith('js-module-')))
      .map(f => path.join(dir, f));
  };

  const moduleFolders = [
    ...getModuleFolders(path.join(contentDir, 'java')),
    ...getModuleFolders(path.join(contentDir, 'javascript'))
  ];

  for (const folderPath of moduleFolders) {
    const folder = path.basename(folderPath);
    const files = fs.readdirSync(folderPath).filter((f) => f.endsWith('.json'));

    // Ambil moduleId dari file json pertama di folder
    const firstLessonFile = files.find(f => f.startsWith('lesson-'));
    let explicitModuleId = null;
    if (firstLessonFile) {
      try {
        const json = JSON.parse(fs.readFileSync(path.join(folderPath, firstLessonFile), 'utf8'));
        explicitModuleId = json.moduleId;
      } catch (e) {}
    }
    let mod = explicitModuleId ? modulesData.find(m => m.id === explicitModuleId) : null;
    
    // Fallback mapping untuk modul lama yang moduleId di file beda dengan id di modules.json
    if (!mod && explicitModuleId === 'java-dasar') mod = modulesData.find(m => m.id === 'dasar');
    
    if (!mod) {
      console.error(`Folder ${folder} tidak punya modul terdaftar`);
      errors++;
      continue;
    }
    allTitlesPerModule[mod.id] = new Set();

    let modSkeletons = 0;
    let modValid = 0;

    for (const file of files) {
      if (file.includes('modules')) continue;
      const filePath = path.join(folderPath, file);
      let data;
      try {
        data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      } catch (e) {
        console.error(`JSON parse error di ${filePath}: ${e.message}`);
        errors++;
        continue;
      }

      if (file.includes('quiz')) {
        const res = QuizSchema.safeParse(data);
        if (!res.success) {
          console.error(
            `Zod validation error di ${filePath}: ${res.error.message}`
          );
          errors++;
        }
        continue;
      }

      const res = LessonSchema.safeParse(data);
      if (!res.success) {
        console.error(
          `Zod validation error di ${filePath}: ${res.error.message}`
        );
        errors++;
        continue;
      }

      if (allLessonIds.has(data.id)) {
        console.error(`ID duplikat: ${data.id}`);
        errors++;
      }
      allLessonIds.add(data.id);

      if (
        !moduleIds.has(data.moduleId) &&
        !(data.moduleId === 'java-dasar' && moduleIds.has('dasar')) &&
        !(data.moduleId === 'java-oop' && moduleIds.has('oop'))
      ) {
        console.error(`moduleId tidak valid: ${data.moduleId} di ${filePath}`);
        errors++;
      }

      if (allTitlesPerModule[mod.id].has(data.title)) {
        console.error(`Judul duplikat: ${data.title} di ${data.moduleId}`);
        errors++;
      }
      allTitlesPerModule[mod.id].add(data.title);

      const isSkeleton =
        data.title.includes('TODO') ||
        data.title.includes('Pelajaran ' + data.order) ||
        data.cards.length === 1 ||
        data.cards.some(
          (c) => c.type === 'theory' && c.content.includes('belum tersedia')
        );

      if (isSkeleton) {
        modSkeletons++;
        skeletonCount++;
      } else {
        modValid++;
        validCount++;

        // Basic requirement checks for non-skeleton
        const theories = data.cards.filter((c) => c.type === 'theory').length;
        const runnables = data.cards.filter(
          (c) => c.type === 'runnable'
        ).length;
        const summaries = data.cards.filter((c) => c.type === 'summary').length;
        const exercises = data.cards.filter((c) =>
          [
            'multiple_choice',
            'fill_blank',
            'code_challenge',
            'reorder',
            'predict_output',
            'understanding_check'
          ].includes(c.type)
        ).length;

        if (theories < 2) {
          console.error(`${data.id}: Kartu teori kurang dari 2`);
          errors++;
        }
        if (summaries < 1) {
          console.error(`${data.id}: Tidak ada summary`);
          errors++;
        }
        if (data.runnable !== false && exercises < 2) {
          console.error(`${data.id}: Latihan kurang dari 2`);
          errors++;
        }

        data.cards.forEach((c) => {
          if (c.type === 'multiple_choice' || c.type === 'predict_output') {
            if (c.answer < 0 || c.answer >= c.options.length) {
              console.error(`${data.id}: Answer out of bounds in ${c.type}`);
              errors++;
            }
          }
          if (c.type === 'fill_blank') {
            const blankCount = (c.code.match(/___/g) || []).length;
            if (blankCount !== c.answers.length) {
              console.error(
                `${data.id}: Jumlah blank ___ tidak sama dengan answers`
              );
              errors++;
            }
          }
          if (c.type === 'reorder') {
            const linesLength = c.lines.length;
            if (
              c.correctOrder.length !== linesLength ||
              new Set(c.correctOrder).size !== linesLength
            ) {
              console.error(`${data.id}: correctOrder tidak valid di reorder`);
              errors++;
            }
          }
          if (c.type === 'theory' && c.image) {
            const imgPath = path.join(contentDir, 'images', c.image.src);
            if (!fs.existsSync(imgPath)) {
              console.error(
                `${data.id}: Gambar tidak ditemukan di content/images/${c.image.src}`
              );
              errors++;
            }
          }
          if (c.type === 'code_challenge') {
            if (
              !c.tests ||
              c.tests.length === 0 ||
              !c.hints ||
              c.hints.length === 0 ||
              !c.solution
            ) {
              console.error(
                `${data.id}: code_challenge kurang test, hint, atau solution`
              );
              errors++;
            }
          }
        });
      }
    }

    if (mod.status === 'ready' && modSkeletons > 0) {
      console.error(`Modul ${mod.id} ready tapi ada ${modSkeletons} skeleton`);
      errors++;
    }

    if (mod.status === 'ready' && mod.lessonCount !== modSkeletons + modValid) {
      console.error(
        `Modul ${mod.id} lessonCount ${mod.lessonCount} tidak sama dengan file ${modSkeletons + modValid}`
      );
      errors++;
    }

    report += `- Modul **${mod.title}**: ${modValid} selesai, ${modSkeletons} skeleton.\n`;
  }

  report += `\nTotal: ${validCount} selesai, ${skeletonCount} skeleton, ${errors} error.\n`;
  const reportPath = path.join(__dirname, '../reports/content.md');
  const reportDir = path.dirname(reportPath);
  if (!fs.existsSync(reportDir)) fs.mkdirSync(reportDir, { recursive: true });
  fs.writeFileSync(reportPath, report);

  if (errors > 0) {
    console.error(`Ada ${errors} error di test konten!`);
    process.exit(1);
  } else {
    console.log('Test konten lolos.');
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
