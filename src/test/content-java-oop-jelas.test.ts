import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import type {
  Lesson, PraktikJavaCard, TheoryCard, UnderstandingCheckCard, SummaryCard, CodeChallengeCard, PanduanLaptopCard,
} from '../types/schema';

/**
 * Java OOP diperjelas (permintaan Lingga 8 Des): masalah nyata, cara kerja, gambar memori atau alur
 * panggil method, alasan aturannya, contoh kode + jejak baris per baris, praktik dengan contoh pola dan
 * letak baris, tantangan kode, lalu cek pemahaman sebelum lanjut. Kartu lama tidak dikurangi.
 */
const dir = path.resolve(__dirname, '../../content/java/module-02-oop');
const RECORD = 38;
const SUDAH = Array.from({ length: 43 }, (_, i) => i + 1).filter((n) => n !== RECORD);
const baca = (n: number): Lesson =>
  JSON.parse(fs.readFileSync(path.join(dir, `lesson-${String(n).padStart(2, '0')}.json`), 'utf-8'));

/** Urutan materi mengikuti daftar Lingga (10 Des); materi yang tidak ada di daftar ditaruh paling akhir. */
const URUTAN = [
  'Pengenalan OOP', 'Membuat Class dan Object', 'Field', 'Method', 'Constructor', 'Constructor Overloading',
  'Variable Shadowing', 'this Keyword', 'Inheritance', 'Override dan super', 'Object Class', 'Polymorphism',
  'Casting', 'Variable Hiding', 'Encapsulation dengan private', 'Package dan Modifier Akses', 'Import',
  'Abstract Class', 'Abstract Method', 'Getter dan Setter', 'Interface', 'Interface Inheritance',
  'Banyak Interface dan Default Method', 'toString', 'equals', 'final', 'Inner Class', 'Anonymous Class', 'Static',
  'Record Class', 'Enum', 'Enum dengan Field', 'Exception: try-catch', 'throw', 'Membuat Exception Sendiri', 'Error',
  'StackTraceElement', 'Try with Resource', 'Annotation', 'Reflection', 'Composition', 'Memilih', 'Proyek Mini',
];

describe('Java OOP: urutan materi (10 Des)', () => {
  const semua = fs.readdirSync(dir).filter((f) => f.startsWith('lesson-'))
    .map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf-8')) as Lesson)
    .sort((a, b) => a.order - b.order);

  it('43 materi, order 1 sampai 43 tanpa celah', () => {
    expect(semua.map((l) => l.order)).toEqual(Array.from({ length: 43 }, (_, i) => i + 1));
  });

  it('judul mengikuti daftar Lingga', () => {
    semua.forEach((l, i) => expect(l.title.startsWith(URUTAN[i]), `${l.order} ${l.title}`).toBe(true));
  });
});

describe('Java OOP: Record Class praktik di laptop', () => {
  const lesson = baca(RECORD);

  it('urutan kartu: 4 teori, contoh kode, jejak, cek, pilihan ganda, panduan laptop, ringkasan', () => {
    expect(lesson.cards.map((c) => c.type)).toEqual([
      'theory', 'theory', 'theory', 'theory', 'runnable', 'theory',
      'understanding_check', 'multiple_choice', 'panduan_laptop', 'summary',
    ]);
  });

  it('panduan laptop: judul Toko OOP sesuai urutan, syarat JDK 16+, kode record', () => {
    const p = lesson.cards[8] as PanduanLaptopCard;
    expect(p.judul).toBe(`Toko OOP ${lesson.order}: Record di Laptop`);
    expect(p.syarat[0]).toMatch(/JDK 17/);
    expect(p.langkah[0].kode).toMatch(/record Produk\(String nama, int harga\)/);
    expect(p.langkah.every((l) => l.teks.length > 0)).toBe(true);
  });

  it('contoh kode yang bisa dijalankan memakai Java 8 (bukan record)', () => {
    const run = lesson.cards[4] as { code: string };
    expect(run.code).not.toMatch(/^record /m);
    expect((lesson.cards[6] as UnderstandingCheckCard).questions.length).toBe(4);
  });
});

describe('Java OOP diperjelas', () => {
  for (const n of SUDAH) {
    const lesson = baca(n);

    describe(`${lesson.id} ${lesson.title}`, () => {
      it('urutan kartu (14 Des, seperti Excel): 4 teori, contoh kode, jejak, cek, pilihan ganda, praktik, tantangan, ringkasan', () => {
        expect(lesson.cards.map((c) => c.type)).toEqual([
          'theory', 'theory', 'theory', 'theory', 'runnable', 'theory',
          'understanding_check', 'multiple_choice', 'praktik_java', 'code_challenge', 'summary',
        ]);
      });

      it('teori: masalah, cara kerja, gambar/alur dengan diagram teks, alasan aturan', () => {
        const teori = lesson.cards.filter((c): c is TheoryCard => c.type === 'theory').map((c) => c.content);
        expect(teori[0].startsWith('### Masalahnya')).toBe(true);
        expect(teori[1].startsWith('### Cara kerjanya')).toBe(true);
        expect(teori[2]).toMatch(/^### (Gambar di memori|Alur )/);
        expect(teori[2]).toMatch(/```text\n/);
        expect(teori[3].startsWith('### Kenapa aturannya begitu')).toBe(true);
      });

      it('jejak baris per baris setelah contoh kode: tabel maks 3 kolom dan hasilnya', () => {
        const jejak = (lesson.cards[5] as TheoryCard).content;
        expect(jejak.startsWith('### Jejak baris per baris')).toBe(true);
        expect(jejak).toMatch(/\n\| Baris \|[^|\n]*\|[^|\n]*\|\n\|---\|---\|---\|/);
        expect(jejak).toMatch(/Hasilnya:\n\n```text\n/);
      });

      it('praktik: contoh Lingga dengan gambar memori, setiap tugas punya tujuan, langkah bernomor, letak, dan petunjuk (14 Des)', () => {
        const card = lesson.cards[8] as PraktikJavaCard;
        expect(card.langkah.length).toBeGreaterThanOrEqual(4);
        expect(card.langkah[0].benar).toMatch(/```text\n/);
        for (const l of card.langkah.slice(1)) {
          // arahan tanpa ambigu (permintaan Lingga 8 Des): tujuan, langkah bernomor per tempat.
          // 14 Des: tugas biasa hanya berisi petunjuk, kode lengkap pindah ke petunjuk setelah salah.
          expect(l.arahan.startsWith('**Tujuan:** ')).toBe(true);
          expect(l.arahan).toContain('**Langkah 1.** ');
          if (l.tantangan) expect(l.arahan).toMatch(/```java\n/);
          else expect(l.petunjuk).toMatch(/```java\n/);
          expect(l.arahan).toMatch(/di bawah|di atas|di baris|ganti baris|ganti bagian|paling bawah file|paling atas/i);
          expect(l.arahan).not.toMatch(/Contoh pola|\.\.\.;|\n\s*\.\.\.\n/);
          if (l.tantangan) expect(l.arahan).toContain('___');
          else expect(l.arahan).not.toContain('___');
        }
      });

      it('cek pemahaman sebelum praktik: tetap 4 soal (permintaan Lingga 9 Des), boleh salah satu', () => {
        const cek = lesson.cards[6] as UnderstandingCheckCard;
        expect(cek.questions.length).toBe(4);
        expect(cek.minCorrect).toBe(cek.questions.length - 1);
        for (const q of cek.questions) {
          expect(new Set(q.options).size).toBe(q.options.length);
          expect(q.answer).toBeLessThan(q.options.length);
        }
      });

      it('tantangan kode setelah praktik: tujuan, langkah dengan ___, hasil, dan kenapa begitu (9 Des)', () => {
        const cc = lesson.cards[9] as CodeChallengeCard;
        expect(cc.prompt.startsWith('**Tujuan:** ')).toBe(true);
        expect(cc.prompt).toContain('**Langkah 1.** ');
        expect(cc.prompt).toContain('___');
        expect(cc.prompt).toContain('**Kenapa begitu?** ');
        const hasil = cc.prompt.match(/\*\*Hasil yang harus muncul\*\*\n\n```text\n([\s\S]*?)\n```/);
        expect(hasil?.[1]).toBe(cc.tests[0].expectedOutput.trimEnd());
        // kerangka = jawaban dengan beberapa bagian diganti ___
        const kerangka = (cc.skeleton ?? '').split('\n');
        const jawaban = cc.solution!.split('\n');
        expect(kerangka.length).toBe(jawaban.length);
        kerangka.forEach((b, i) => {
          if (!b.includes('___')) expect(b).toBe(jawaban[i]);
        });
      });

      it('ringkasan minimal 4 poin', () => {
        expect((lesson.cards[10] as SummaryCard).points.length).toBeGreaterThanOrEqual(4);
      });
    });
  }
});
