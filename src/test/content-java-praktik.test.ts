import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import type { Lesson, PraktikJavaCard, TheoryCard } from '../types/schema';
import { cekWajib, keluaranSama, kodeAwalLangkah } from '../lib/praktikJava';

/**
 * Java Dasar: setiap materi punya praktik bersama Lingga (proyek bersambung "Kasir Warung").
 * Keluaran setiap jawaban diperiksa dengan Java 8 sungguhan oleh scripts/test-java.js.
 */
describe('Praktik bersama Lingga di Java Dasar', () => {
  const dir = path.resolve(__dirname, '../../content/java/module-01-dasar');
  const files = fs.readdirSync(dir).filter((f) => f.startsWith('lesson-')).sort();

  for (const file of files) {
    const lesson: Lesson = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));

    describe(`${lesson.id} ${lesson.title}`, () => {
      const idx = lesson.cards.findIndex((c) => c.type === 'praktik_java');
      const card = lesson.cards[idx] as PraktikJavaCard;

      it('satu kartu praktik sesudah soal (cek pemahaman, pilihan ganda), sebelum tantangan kode (14 Des)', () => {
        expect(lesson.cards.filter((c) => c.type === 'praktik_java').length).toBe(1);
        expect(lesson.cards[idx - 1].type).toBe('multiple_choice');
        expect(lesson.cards[idx - 2].type).toBe('understanding_check');
        expect(lesson.cards[idx - 3].type).toBe('theory');
        expect(lesson.cards[idx + 1].type).toBe('code_challenge');
        expect(lesson.cards.slice(idx + 1).some((c) => c.type === 'theory')).toBe(false);
      });

      it('judul berurutan sebagai proyek bersambung', () => {
        expect(card.judul).toMatch(new RegExp(`^Kasir Warung ${lesson.order}: `));
      });

      it('contoh Lingga di langkah pertama, lalu minimal 2 tugas', () => {
        expect(card.langkah[0].otomatis).toBe(true);
        expect(card.langkah.slice(1).some((l) => l.otomatis)).toBe(false);
        expect(card.langkah.filter((l) => !l.otomatis).length).toBeGreaterThanOrEqual(2);
      });

      it('setiap tugas punya petunjuk, kode awal yang belum selesai, dan jawaban yang memenuhi pola wajib', () => {
        card.langkah.forEach((l, i) => {
          expect(l.jawaban).toMatch(/public class Main/);
          expect(l.keluaran.length).toBeGreaterThan(0);
          for (const w of l.wajib ?? []) expect(() => new RegExp(w.pola)).not.toThrow();
          expect(cekWajib(l.jawaban, l.wajib)).toBeNull();
          if (l.otomatis) return;
          expect(l.petunjuk.length).toBeGreaterThan(0);
          const awal = kodeAwalLangkah(card, i);
          expect(awal.trim()).not.toBe(l.jawaban.trim());
          // langkah setelahnya melanjutkan jawaban ini, jadi keluaran langkah ini tidak boleh sama dengan langkah berikutnya
          const berikut = card.langkah[i + 1];
          if (berikut) expect(keluaranSama(berikut.keluaran, l.keluaran)).toBe(false);
        });
      });

      it('materi diperjelas: ada kartu "Gampangnya begini" dan jejak contoh kode', () => {
        const teori = lesson.cards.filter((c): c is TheoryCard => c.type === 'theory').map((c) => c.content);
        expect(teori[1].startsWith('### Gampangnya begini')).toBe(true);
        const r = lesson.cards.findIndex((c) => c.type === 'runnable');
        const jejak = lesson.cards[r + 1] as TheoryCard;
        expect(jejak.type).toBe('theory');
        expect(jejak.content.startsWith('### Pelan-pelan')).toBe(true);
        expect(jejak.content).toMatch(/Hasilnya:\n\n```text\n/);
      });
    });
  }
});

/** Java OOP: setiap materi punya praktik bersama Lingga (proyek bersambung "Toko OOP"). */
describe('Praktik bersama Lingga di Java OOP', () => {
  const dir = path.resolve(__dirname, '../../content/java/module-02-oop');
  const files = fs.readdirSync(dir).filter((f) => f.startsWith('lesson-')).sort();

  it('ada 43 materi', () => {
    expect(files.length).toBe(43);
  });

  for (const file of files) {
    const lesson: Lesson = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));
    // Record butuh Java 16+, editor website Java 8: praktiknya di laptop (permintaan Lingga 10 Des)
    if (lesson.id === 'java-oop-38') continue;

    describe(`${lesson.id} ${lesson.title}`, () => {
      const idx = lesson.cards.findIndex((c) => c.type === 'praktik_java');
      const card = lesson.cards[idx] as PraktikJavaCard;

      it('satu kartu praktik sesudah soal (cek pemahaman, pilihan ganda), lalu tantangan kode (14 Des)', () => {
        expect(lesson.cards.filter((c) => c.type === 'praktik_java').length).toBe(1);
        expect(idx).toBeGreaterThan(lesson.cards.findIndex((c) => c.type === 'runnable'));
        expect(lesson.cards[idx - 2].type).toBe('understanding_check');
        expect(lesson.cards[idx - 1].type).toBe('multiple_choice');
        expect(lesson.cards[idx + 1].type).toBe('code_challenge');
      });

      it('judul berurutan sebagai proyek bersambung', () => {
        expect(card.judul).toMatch(new RegExp(`^Toko OOP ${lesson.order}: `));
      });

      it('contoh Lingga di langkah pertama, lalu minimal 2 tugas dengan kode awal yang belum selesai', () => {
        expect(card.langkah[0].otomatis).toBe(true);
        expect(card.langkah.slice(1).some((l) => l.otomatis)).toBe(false);
        expect(card.langkah.filter((l) => !l.otomatis).length).toBeGreaterThanOrEqual(2);
        card.langkah.forEach((l, i) => {
          expect(l.jawaban).toMatch(/public class Main/);
          expect(l.keluaran.length).toBeGreaterThan(0);
          expect(cekWajib(l.jawaban, l.wajib)).toBeNull();
          if (l.otomatis) return;
          expect(l.petunjuk.length).toBeGreaterThan(0);
          expect(kodeAwalLangkah(card, i).trim()).not.toBe(l.jawaban.trim());
          const berikut = card.langkah[i + 1];
          if (berikut) expect(keluaranSama(berikut.keluaran, l.keluaran)).toBe(false);
        });
      });
    });
  }
});

/** Java Collection: setiap materi punya praktik bersama Lingga (proyek bersambung "Gudang Toko", lanjutan Toko OOP). */
describe('Praktik bersama Lingga di Java Collection', () => {
  const dir = path.resolve(__dirname, '../../content/java/module-04-collection');
  const files = fs.readdirSync(dir).filter((f) => f.startsWith('lesson-')).sort();

  it('ada 12 materi', () => {
    expect(files.length).toBe(12);
  });

  for (const file of files) {
    const lesson: Lesson = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));

    describe(`${lesson.id} ${lesson.title}`, () => {
      const idx = lesson.cards.findIndex((c) => c.type === 'praktik_java');
      const card = lesson.cards[idx] as PraktikJavaCard;

      it('punya satu kartu praktik tepat setelah contoh kode dan sebelum cek pemahaman', () => {
        expect(lesson.cards.filter((c) => c.type === 'praktik_java').length).toBe(1);
        expect(lesson.cards[idx - 1].type).toBe('runnable');
        expect(lesson.cards[idx + 1].type).toBe('understanding_check');
      });

      it('judul berurutan sebagai proyek bersambung', () => {
        expect(card.judul).toMatch(new RegExp(`^Gudang Toko ${lesson.order}: `));
      });

      it('contoh Lingga di langkah pertama, lalu 2 tugas yang melanjutkan kode sebelumnya', () => {
        expect(card.langkah[0].otomatis).toBe(true);
        expect(card.langkah.slice(1).some((l) => l.otomatis)).toBe(false);
        expect(card.langkah.filter((l) => !l.otomatis).length).toBeGreaterThanOrEqual(2);
        card.langkah.forEach((l, i) => {
          expect(l.jawaban).toMatch(/public class Main/);
          expect(l.jawaban).not.toMatch(/\bList\.of\(|\bMap\.of\(|\bvar\s+\w+\s*=|->/);
          expect(l.keluaran.length).toBeGreaterThan(0);
          expect(cekWajib(l.jawaban, l.wajib)).toBeNull();
          if (l.otomatis) return;
          expect(l.petunjuk.length).toBeGreaterThan(0);
          const awal = kodeAwalLangkah(card, i);
          expect(awal.trim()).not.toBe(l.jawaban.trim());
          expect(cekWajib(awal, l.wajib)).not.toBeNull();
          const berikut = card.langkah[i + 1];
          if (berikut) expect(keluaranSama(berikut.keluaran, l.keluaran)).toBe(false);
        });
      });
    });
  }
});

/** Java Standard Classes: praktik bersama Lingga berupa "Proyek Todolist" yang bersambung, setelah teori dan sebelum cek pemahaman. */
describe('Praktik bersama Lingga di Java Standard Classes', () => {
  const dir = path.resolve(__dirname, '../../content/java/module-05-standard-classes');
  const files = fs.readdirSync(dir).filter((f) => f.startsWith('lesson-')).sort();

  it('ada 16 materi', () => {
    expect(files.length).toBe(16);
  });

  for (const file of files) {
    const lesson: Lesson = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));

    describe(`${lesson.id} ${lesson.title}`, () => {
      const idx = lesson.cards.findIndex((c) => c.type === 'praktik_java');
      const card = lesson.cards[idx] as PraktikJavaCard;

      it('punya satu kartu praktik setelah contoh kode dan teori, tepat sebelum cek pemahaman', () => {
        expect(lesson.cards.filter((c) => c.type === 'praktik_java').length).toBe(1);
        expect(lesson.cards.findIndex((c) => c.type === 'runnable')).toBeLessThan(idx);
        expect(lesson.cards[idx + 1].type).toBe('understanding_check');
      });

      it('judul berurutan sebagai Proyek Todolist', () => {
        expect(card.judul).toMatch(new RegExp(`^Proyek Todolist ${lesson.order}: `));
      });

      it('contoh Lingga di langkah pertama, lalu 2 tugas yang melanjutkan kode sebelumnya', () => {
        expect(card.langkah[0].otomatis).toBe(true);
        expect(card.langkah.slice(1).some((l) => l.otomatis)).toBe(false);
        expect(card.langkah.filter((l) => !l.otomatis).length).toBeGreaterThanOrEqual(2);
        card.langkah.forEach((l, i) => {
          expect(l.jawaban).toMatch(/public class Main/);
          expect(l.jawaban).not.toMatch(/\bList\.of\(|\bMap\.of\(|\bvar\s+\w+\s*=|->/);
          expect(l.keluaran.length).toBeGreaterThan(0);
          expect(cekWajib(l.jawaban, l.wajib)).toBeNull();
          if (l.otomatis) return;
          expect(l.petunjuk.length).toBeGreaterThan(0);
          const awal = kodeAwalLangkah(card, i);
          expect(awal.trim()).not.toBe(l.jawaban.trim());
          expect(cekWajib(awal, l.wajib)).not.toBeNull();
          const berikut = card.langkah[i + 1];
          if (berikut) expect(keluaranSama(berikut.keluaran, l.keluaran)).toBe(false);
        });
      });
    });
  }
});

/** Java Generics: praktik bersama Lingga "Todolist Generik" yang bersambung, setelah teori dan sebelum cek pemahaman. */
describe('Praktik bersama Lingga di Java Generics', () => {
  const dir = path.resolve(__dirname, '../../content/java/module-06-generics');
  const files = fs.readdirSync(dir).filter((f) => f.startsWith('lesson-')).sort();

  it('ada 13 materi', () => {
    expect(files.length).toBe(13);
  });

  for (const file of files) {
    const lesson: Lesson = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));

    describe(`${lesson.id} ${lesson.title}`, () => {
      const idx = lesson.cards.findIndex((c) => c.type === 'praktik_java');
      const card = lesson.cards[idx] as PraktikJavaCard;

      it('punya satu kartu praktik setelah contoh kode dan teori, tepat sebelum cek pemahaman', () => {
        expect(lesson.cards.filter((c) => c.type === 'praktik_java').length).toBe(1);
        expect(lesson.cards.findIndex((c) => c.type === 'runnable')).toBeLessThan(idx);
        expect(lesson.cards[idx + 1].type).toBe('understanding_check');
      });

      it('judul berurutan sebagai Todolist Generik', () => {
        expect(card.judul).toMatch(new RegExp(`^Todolist Generik ${lesson.order}: `));
      });

      it('contoh Lingga di langkah pertama, lalu 2 tugas yang melanjutkan kode sebelumnya', () => {
        expect(card.langkah[0].otomatis).toBe(true);
        expect(card.langkah.slice(1).some((l) => l.otomatis)).toBe(false);
        expect(card.langkah.filter((l) => !l.otomatis).length).toBeGreaterThanOrEqual(2);
        card.langkah.forEach((l, i) => {
          expect(l.jawaban).toMatch(/public class Main/);
          expect(l.jawaban).not.toMatch(/\bList\.of\(|\bMap\.of\(|\bvar\s+\w+\s*=|->/);
          expect(l.keluaran.length).toBeGreaterThan(0);
          expect(cekWajib(l.jawaban, l.wajib)).toBeNull();
          if (l.otomatis) return;
          expect(l.petunjuk.length).toBeGreaterThan(0);
          const awal = kodeAwalLangkah(card, i);
          expect(awal.trim()).not.toBe(l.jawaban.trim());
          expect(cekWajib(awal, l.wajib)).not.toBeNull();
          const berikut = card.langkah[i + 1];
          if (berikut) expect(keluaranSama(berikut.keluaran, l.keluaran)).toBe(false);
        });
      });
    });
  }
});

/** Java Lambda: praktik bersama Lingga "Todolist Lambda" yang bersambung, setelah teori dan sebelum cek pemahaman. */
describe('Praktik bersama Lingga di Java Lambda', () => {
  const dir = path.resolve(__dirname, '../../content/java/module-07-lambda');
  const files = fs.readdirSync(dir).filter((f) => f.startsWith('lesson-')).sort();

  it('ada 9 materi', () => {
    expect(files.length).toBe(9);
  });

  for (const file of files) {
    const lesson: Lesson = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));

    describe(`${lesson.id} ${lesson.title}`, () => {
      const idx = lesson.cards.findIndex((c) => c.type === 'praktik_java');
      const card = lesson.cards[idx] as PraktikJavaCard;

      it('punya satu kartu praktik setelah contoh kode dan teori, tepat sebelum cek pemahaman', () => {
        expect(lesson.cards.filter((c) => c.type === 'praktik_java').length).toBe(1);
        expect(lesson.cards.findIndex((c) => c.type === 'runnable')).toBeLessThan(idx);
        expect(lesson.cards[idx + 1].type).toBe('understanding_check');
      });

      it('judul berurutan sebagai Todolist Lambda', () => {
        expect(card.judul).toMatch(new RegExp(`^Todolist Lambda ${lesson.order}: `));
      });

      it('contoh Lingga di langkah pertama, lalu 2 tugas yang melanjutkan kode sebelumnya', () => {
        expect(card.langkah[0].otomatis).toBe(true);
        expect(card.langkah.slice(1).some((l) => l.otomatis)).toBe(false);
        expect(card.langkah.filter((l) => !l.otomatis).length).toBeGreaterThanOrEqual(2);
        card.langkah.forEach((l, i) => {
          expect(l.jawaban).toMatch(/public class Main/);
          expect(l.jawaban).not.toMatch(/\bList\.of\(|\bMap\.of\(|\bvar\s+\w+\s*=/);
          expect(l.keluaran.length).toBeGreaterThan(0);
          expect(cekWajib(l.jawaban, l.wajib)).toBeNull();
          if (l.otomatis) return;
          expect(l.petunjuk.length).toBeGreaterThan(0);
          const awal = kodeAwalLangkah(card, i);
          expect(awal.trim()).not.toBe(l.jawaban.trim());
          expect(cekWajib(awal, l.wajib)).not.toBeNull();
          const berikut = card.langkah[i + 1];
          if (berikut) expect(keluaranSama(berikut.keluaran, l.keluaran)).toBe(false);
        });
      });
    });
  }
});

/** Kelas JavaScript: praktik bersama Lingga "Todolist JS" (bahasa javascript), setelah teori dan sebelum cek pemahaman. */
const MODUL_JS: [string, string, number][] = [
  ['js-module-01-dasar', 'Todolist JS', 59],
  ['js-module-01c-todolist', 'Aplikasi Todolist', 8],
  ['js-module-02-oop', 'Todolist OOP', 20],
  ['js-module-03-dom', 'Todolist DOM', 20],
  ['js-module-04-stdlib', 'Todolist Pustaka', 18],
  ['js-module-05-async', 'Todolist Async', 18],
  ['js-module-06-modules', 'Todolist Modular', 18],
];
for (const [folder, awalan, jumlah] of MODUL_JS) {
  describe(`Praktik bersama Lingga di ${folder}`, () => {
    const dir = path.resolve(__dirname, '../../content/javascript', folder);
    const files = fs.readdirSync(dir).filter((f) => f.startsWith('lesson-')).sort();

    it(`ada ${jumlah} materi`, () => {
      expect(files.length).toBe(jumlah);
    });

    for (const file of files) {
      const lesson: Lesson = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));
      describe(`${lesson.id} ${lesson.title}`, () => {
        const idx = lesson.cards.findIndex((c) => c.type === 'praktik_java');
        const card = lesson.cards[idx] as PraktikJavaCard;

        it('satu kartu praktik JavaScript setelah contoh kode, tepat sebelum cek pemahaman', () => {
          expect(lesson.cards.filter((c) => c.type === 'praktik_java').length).toBe(1);
          expect(card.bahasa).toBe('javascript');
          expect(lesson.cards.findIndex((c) => c.type === 'runnable')).toBeLessThan(idx);
          expect(lesson.cards[idx + 1].type).toBe('understanding_check');
          expect(card.judul).toMatch(new RegExp(`^${awalan} ${lesson.order}: `));
        });

        it('contoh Lingga, lalu tugas yang melanjutkan kode sebelumnya', () => {
          expect(card.langkah[0].otomatis).toBe(true);
          expect(card.langkah.slice(1).some((l) => l.otomatis)).toBe(false);
          expect(card.langkah.filter((l) => !l.otomatis).length).toBeGreaterThanOrEqual(2);
          card.langkah.forEach((l, i) => {
            expect(l.keluaran.length).toBeGreaterThan(0);
            expect(cekWajib(l.jawaban, l.wajib)).toBeNull();
            if (l.otomatis) return;
            expect(l.petunjuk.length).toBeGreaterThan(0);
            expect((l.wajib ?? []).length).toBeGreaterThan(0);
            const awal = kodeAwalLangkah(card, i);
            expect(awal.trim()).not.toBe(l.jawaban.trim());
            expect(cekWajib(awal, l.wajib)).not.toBeNull();
            const berikut = card.langkah[i + 1];
            if (berikut) expect(keluaranSama(berikut.keluaran, l.keluaran)).toBe(false);
          });
        });
      });
    }
  });
}

/**
 * Java Stream: 6 kartu teori per materi, praktik bersama Lingga 5 langkah (contoh, 3 tugas, 1 tantangan)
 * tepat sebelum cek pemahaman. Proyek Aplikasi Todolist memakai pola praktik dulu, lihat content-java-todolist.test.ts.
 */
for (const [folder, awalan, banyak] of [
  ['module-08-stream', 'Todolist Stream', 12],
] as const) {
  describe(`Praktik bersama Lingga di ${folder}`, () => {
    const dir = path.resolve(__dirname, '../../content/java', folder);
    const files = fs.readdirSync(dir).filter((f) => f.startsWith('lesson-')).sort();

    it(`ada ${banyak} materi`, () => {
      expect(files.length).toBe(banyak);
    });

    for (const file of files) {
      const lesson: Lesson = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));

      describe(`${lesson.id} ${lesson.title}`, () => {
        const idx = lesson.cards.findIndex((c) => c.type === 'praktik_java');
        const card = lesson.cards[idx] as PraktikJavaCard;

        it('6 kartu teori, termasuk "Gampangnya begini" dan jejak contoh kode', () => {
          const teori = lesson.cards.filter((c): c is TheoryCard => c.type === 'theory');
          expect(teori.length).toBe(6);
          for (const t of teori) expect(t.content.length).toBeGreaterThanOrEqual(150);
          expect(teori.reduce((n, t) => n + t.content.length, 0)).toBeGreaterThanOrEqual(3000);
          expect(teori[1].content.startsWith('### Gampangnya begini')).toBe(true);
          const r = lesson.cards.findIndex((c) => c.type === 'runnable');
          const jejak = lesson.cards[r + 1] as TheoryCard;
          expect(jejak.type).toBe('theory');
          expect(jejak.content.startsWith('### Pelan-pelan')).toBe(true);
          expect(jejak.content).toMatch(/Hasilnya:\n\n```text\n/);
        });

        it('satu kartu praktik setelah contoh kode dan teori, tepat sebelum cek pemahaman', () => {
          expect(lesson.cards.filter((c) => c.type === 'praktik_java').length).toBe(1);
          expect(lesson.cards.findIndex((c) => c.type === 'runnable')).toBeLessThan(idx);
          expect(lesson.cards[idx - 1].type).toBe('theory');
          expect(lesson.cards[idx + 1].type).toBe('understanding_check');
          expect(card.judul).toMatch(new RegExp(`^${awalan} ${lesson.order}: `));
        });

        it('5 langkah: contoh Lingga, 3 tugas, 1 tantangan, masing-masing melanjutkan kode sebelumnya', () => {
          expect(card.langkah.length).toBe(5);
          expect(card.langkah[0].otomatis).toBe(true);
          expect(card.langkah.slice(1).some((l) => l.otomatis)).toBe(false);
          expect(card.langkah.slice(1, 4).some((l) => l.tantangan)).toBe(false);
          expect(card.langkah[4].tantangan).toBe(true);
          card.langkah.forEach((l, i) => {
            expect(l.jawaban).toMatch(/public class Main/);
            expect(l.jawaban).not.toMatch(/\bList\.of\(|\bMap\.of\(|\bvar\s+\w+\s*=/);
            expect(l.keluaran.length).toBeGreaterThan(0);
            expect(cekWajib(l.jawaban, l.wajib)).toBeNull();
            if (l.otomatis) return;
            expect(l.petunjuk.length).toBeGreaterThan(0);
            const awal = kodeAwalLangkah(card, i);
            expect(awal.trim()).not.toBe(l.jawaban.trim());
            expect(cekWajib(awal, l.wajib)).not.toBeNull();
            const berikut = card.langkah[i + 1];
            if (berikut) expect(keluaranSama(berikut.keluaran, l.keluaran)).toBe(false);
          });
        });
      });
    }
  });
}
