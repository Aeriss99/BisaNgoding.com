import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { EditorState } from '@codemirror/state';
import { java } from '@codemirror/lang-java';
import { CompletionContext } from '@codemirror/autocomplete';
import { cariSalahHuruf, saranJava, editorPintarUntuk, namaDeklarasi } from './editorJavaPintar';

function saran(kode: string, explicit = false) {
  const pos = kode.indexOf('|');
  const teks = kode.replace('|', '');
  const state = EditorState.create({ doc: teks, extensions: [java()] });
  const hasil = saranJava(new CompletionContext(state, pos, explicit));
  return hasil ? hasil.options.map((o) => o.label) : null;
}

describe('editor Java pintar: cakupan', () => {
  it('hanya modul Java setelah Java Dasar dan Proyek Todolist', () => {
    expect(editorPintarUntuk('java', 'dasar')).toBe(false);
    expect(editorPintarUntuk('java', 'java-dasar')).toBe(false);
    expect(editorPintarUntuk('java', 'java-dasar-todolist')).toBe(false);
    expect(editorPintarUntuk('java', 'java-oop')).toBe(true);
    expect(editorPintarUntuk('java', 'java-21')).toBe(true);
    expect(editorPintarUntuk(undefined, 'stream')).toBe(true);
    expect(editorPintarUntuk('javascript', 'js-oop')).toBe(false);
  });

  it('cocok dengan moduleId asli di setiap materi Java', () => {
    const akar = path.resolve(__dirname, '../../content/java');
    for (const folder of fs.readdirSync(akar).filter((f) => f.startsWith('module-'))) {
      const polos = folder.includes('01-dasar') || folder.includes('01c-todolist');
      for (const f of fs.readdirSync(path.join(akar, folder)).filter((n) => /^lesson-\d+\.json$/.test(n))) {
        const lesson = JSON.parse(fs.readFileSync(path.join(akar, folder, f), 'utf-8'));
        expect(editorPintarUntuk('java', lesson.moduleId), lesson.id).toBe(!polos);
      }
    }
  });
});

describe('editor Java pintar: saran otomatis', () => {
  it('template IntelliJ dan class umum', () => {
    expect(saran('class A { void m() { so| } }')).toContain('sout');
    expect(saran('class A { void m() { so| } }')?.[0]).toBe('sout');
    expect(saran('class A { ps| }')).toContain('psvm');
    expect(saran('class A { void m() { Str| } }')).toEqual(expect.arrayContaining(['String', 'StringBuilder']));
  });

  it('method setelah titik sesuai tipe variabel', () => {
    expect(saran('class A { void m() { String nama = "x"; nama.| } }')).toEqual(expect.arrayContaining(['length', 'toUpperCase', 'equals']));
    expect(saran('class A { void m() { List<String> daftar = new ArrayList<>(); daftar.| } }')).toEqual(expect.arrayContaining(['add', 'size', 'get', 'stream']));
    expect(saran('class A { void m() { Map<String, Integer> stok = new HashMap<>(); stok.| } }')).toEqual(expect.arrayContaining(['put', 'getOrDefault', 'containsKey']));
    expect(saran('class A { void m() { System.out.| } }')).toEqual(expect.arrayContaining(['println', 'print', 'printf']));
    expect(saran('class A { void m() { System.| } }')).toEqual(expect.arrayContaining(['out', 'currentTimeMillis']));
    expect(saran('class A { void m() { Math.| } }')).toEqual(expect.arrayContaining(['max', 'sqrt']));
  });

  it('nama buatan sendiri ikut disarankan', () => {
    const s = saran('class Produk { int hargaJual; int hitungTotal(int n) { return 0; } void m() { int jumlahBarang = 1; jum| } }')!;
    expect(s).toEqual(expect.arrayContaining(['Produk', 'jumlahBarang', 'hitungTotal']));
  });

  it('tidak ada saran di dalam string atau komentar', () => {
    expect(saran('class A { void m() { String s = "so|"; } }')).toBeNull();
    expect(saran('class A { // so|\n }')).toBeNull();
  });
});

describe('editor Java pintar: tanda salah huruf besar/kecil', () => {
  const salah = (kode: string) => cariSalahHuruf(kode).map((s) => `${s.tertulis}->${s.benar}`);

  it('menandai tipe, class statis, kata kunci, dan method yang salah huruf', () => {
    expect(salah('public class A { public static void main(string[] args) { string nama = "x"; system.out.println(nama); } }'))
      .toEqual(['string->String', 'string->String', 'system->System']);
    expect(salah('class A { void m() { List<String> a = new Arraylist<>(); } }')).toEqual(['Arraylist->ArrayList']);
    expect(salah('Public class A { Static Int x; }')).toEqual(['Public->public', 'Static->static', 'Int->int']);
    expect(salah('class A { void m() { System.out.Println("x"); String s = "a"; s.Length(); } }')).toEqual(['Println->println', 'Length->length']);
  });

  it('tidak menandai nama yang dideklarasikan, primitif, konstanta, string, dan komentar', () => {
    expect(salah('class A { void m(List<String> list) { list.add("x"); double harga = 1; long n = 2; boolean ok = true; } }')).toEqual([]);
    expect(salah('enum Level { MAX, MIN } class A { Level l = Level.MAX; Class<?> c = A.class; }')).toEqual([]);
    expect(salah('class A { String s = "string system Public"; // string system\n }')).toEqual([]);
  });

  it('tidak ada tanda palsu di semua kode Java modul OOP ke atas', () => {
    const akar = path.resolve(__dirname, '../../content/java');
    const kode: { asal: string; isi: string }[] = [];
    for (const folder of fs.readdirSync(akar)) {
      if (!folder.startsWith('module-') || folder.includes('01-dasar') || folder.includes('01c-todolist')) continue;
      for (const f of fs.readdirSync(path.join(akar, folder)).filter((n) => /^lesson-\d+\.json$/.test(n))) {
        const lesson = JSON.parse(fs.readFileSync(path.join(akar, folder, f), 'utf-8'));
        lesson.cards.forEach((c: any, i: number) => {
          const asal = `${lesson.id} kartu ${i}`;
          if (c.code && /class\s/.test(c.code)) kode.push({ asal, isi: c.code });
          if (c.solution) kode.push({ asal: asal + ' solusi', isi: c.solution });
          for (const l of c.langkah ?? []) if (l.jawaban) kode.push({ asal: asal + ' praktik', isi: l.jawaban });
        });
      }
    }
    expect(kode.length).toBeGreaterThan(300);
    const palsu = kode.flatMap((k) => cariSalahHuruf(k.isi).map((s) => `${k.asal}: ${s.tertulis}->${s.benar}`));
    expect(palsu).toEqual([]);
  });

  it('namaDeklarasi menemukan variabel, parameter, dan method', () => {
    const d = namaDeklarasi('class Toko { private final Map<String, List<Integer>> stok; int total(int n) { for (String s : daftar) {} return n; } }');
    expect(d.kelas.has('Toko')).toBe(true);
    expect(d.variabel.get('stok')).toBe('Map');
    expect(d.variabel.has('n')).toBe(true);
    expect(d.variabel.get('s')).toBe('String');
    expect(d.method.has('total')).toBe(true);
  });
});
