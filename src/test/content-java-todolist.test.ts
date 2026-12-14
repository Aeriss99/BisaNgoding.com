import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import type { Lesson, PraktikJavaCard, TheoryCard, RunnableCard, UnderstandingCheckCard } from '../types/schema';
import { cekWajib, keluaranSama, kodeAwalLangkah } from '../lib/praktikJava';

/**
 * Proyek Aplikasi Todolist (setelah Java Dasar), pola "praktik dulu" (permintaan Lingga 4 Des):
 * teori pendek (contoh + perumpamaan), tabel jejak, contoh kode untuk ditebak lalu diubah angkanya,
 * satu kartu "Awas", cek pemahaman, lalu praktik dengan arahan berupa petunjuk (kode lengkap ada di petunjuk setelah salah).
 */
const dir = path.resolve(__dirname, '../../content/java/module-01c-todolist');
const files = fs.readdirSync(dir).filter((f) => /^lesson-\d+\.json$/.test(f)).sort();

describe('Proyek Aplikasi Todolist: pola praktik dulu', () => {
  it('ada 10 materi', () => {
    expect(files.length).toBe(10);
  });

  for (const file of files) {
    const lesson: Lesson = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));

    describe(`${lesson.id} ${lesson.title}`, () => {
      it('urutan kartu (14 Des): coba dulu, jejak, contoh kode, awas, cek, praktik, tantangan kode, ringkasan', () => {
        expect(lesson.cards.map((c) => c.type)).toEqual([
          'theory', 'theory', 'runnable', 'theory', 'understanding_check', 'praktik_java', 'code_challenge', 'summary',
        ]);
      });

      it('teori pendek: total di bawah 1400 huruf, tiap kartu punya judul tetap', () => {
        const teori = lesson.cards.filter((c): c is TheoryCard => c.type === 'theory').map((c) => c.content);
        expect(teori[0].startsWith('### Coba dulu')).toBe(true);
        expect(teori[0]).toMatch(/```java\n/);
        expect(teori[1].startsWith('### Jejak baris per baris')).toBe(true);
        expect(teori[1]).toMatch(/\n\|.*\|\n\|---/);
        expect(teori[1]).toMatch(/Hasilnya:\n\n```text\n/);
        expect(teori[2].startsWith('### Awas, sering keliru')).toBe(true);
        expect(teori.reduce((n, t) => n + t.length, 0)).toBeLessThan(1400);
      });

      it('contoh kode: tebak dulu, lalu minimal 2 hal untuk diubah', () => {
        const run = lesson.cards.find((c): c is RunnableCard => c.type === 'runnable')!;
        expect(run.predict).toBeDefined();
        expect(run.predict!.answer).toBeLessThan(run.predict!.options.length);
        expect(new Set(run.predict!.options).size).toBe(run.predict!.options.length);
        expect((run.tryThis ?? []).length).toBeGreaterThanOrEqual(2);
        for (const t of run.tryThis ?? []) expect(t.hint).toBeTruthy();
      });

      it('praktik: contoh Lingga, 3 tugas dengan petunjuk dan letaknya, 1 tantangan', () => {
        const card = lesson.cards.find((c): c is PraktikJavaCard => c.type === 'praktik_java')!;
        expect(card.judul).toMatch(new RegExp(`^Aplikasi Todolist ${lesson.order}: `));
        expect(card.langkah.length).toBe(5);
        expect(card.langkah[0].otomatis).toBe(true);
        expect(card.langkah.slice(1).some((l) => l.otomatis)).toBe(false);
        expect(card.langkah.slice(1, 4).some((l) => l.tantangan)).toBe(false);
        expect(card.langkah[4].tantangan).toBe(true);
        card.langkah.forEach((l, i) => {
          expect(l.jawaban).toMatch(/public class Main/);
          expect(l.keluaran.length).toBeGreaterThan(0);
          expect(cekWajib(l.jawaban, l.wajib)).toBeNull();
          if (l.otomatis) return;
          expect(l.petunjuk.length).toBeGreaterThan(0);
          expect((l.wajib ?? []).length).toBeGreaterThan(0);
          // arahan tugas biasa menyebut letaknya; kode lengkapnya ada di petunjuk (14 Des)
          if (!l.tantangan) {
            expect(l.petunjuk).toMatch(/```java\n/);
            expect(l.arahan).toMatch(/di bawah|di akhir|di baris|setelah|ganti|sebelum/i);
          }
          const awal = kodeAwalLangkah(card, i);
          expect(awal.trim()).not.toBe(l.jawaban.trim());
          expect(cekWajib(awal, l.wajib)).not.toBeNull();
          const berikut = card.langkah[i + 1];
          if (berikut) expect(keluaranSama(berikut.keluaran, l.keluaran)).toBe(false);
        });
      });

      it('cek pemahaman: 3 soal dengan pilihan unik dan penjelasan', () => {
        const cek = lesson.cards.find((c): c is UnderstandingCheckCard => c.type === 'understanding_check')!;
        expect(cek.questions.length).toBe(3);
        for (const q of cek.questions) {
          expect(new Set(q.options).size).toBe(q.options.length);
          expect(q.answer).toBeLessThan(q.options.length);
          expect(q.explanation.length).toBeGreaterThan(0);
        }
      });
    });
  }
});
