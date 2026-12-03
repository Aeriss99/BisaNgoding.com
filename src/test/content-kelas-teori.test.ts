import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import type { Lesson, TheoryCard, UnderstandingCheckCard, SkenarioCard, PraktikTerminalCard } from '../types/schema';

/**
 * Kelas Kerja Jadi Software Engineer dan Microservices (permintaan Lingga 18 Nov, diperluas 3 Des):
 * 5 modul x 5 materi. Setiap materi: 6 kartu teori, praktik (kalau ada), kartu skenario kerja,
 * cek pemahaman 3 soal, ringkasan. Setiap modul punya quiz 20 soal.
 * Praktik: terminal Git di kse-alur-04; simulasi Docker Compose dan panduan laptop di ms-operasi-03.
 */
const AKAR = path.resolve(__dirname, '../../content');

const PRAKTIK: Record<string, string[]> = {
  'kse-alur-04': ['praktik_terminal'],
  'ms-operasi-03': ['praktik_terminal', 'panduan_laptop'],
};

for (const kelas of ['kerja-se', 'microservices']) {
  describe(`Kelas ${kelas}`, () => {
    const modules: { id: string; lessonCount: number; requires?: string }[] = JSON.parse(fs.readFileSync(path.join(AKAR, kelas, 'modules.json'), 'utf-8'));
    const folder = fs.readdirSync(path.join(AKAR, kelas)).filter((n) => n.startsWith('modul-')).sort();

    it('5 modul berurutan, masing-masing 5 materi', () => {
      expect(modules.length).toBe(5);
      expect(folder.length).toBe(5);
      for (const m of modules) expect(m.lessonCount).toBe(5);
      for (let i = 1; i < modules.length; i++) expect(modules[i].requires).toBe(modules[i - 1].id);
    });

    for (const f of folder) {
      const dir = path.join(AKAR, kelas, f);
      const files = fs.readdirSync(dir).filter((n) => /^lesson-\d+\.json$/.test(n)).sort();

      it(`${f}: quiz 20 soal dengan 4 pilihan unik dan kunci valid`, () => {
        const quiz: { question: string; options: string[]; answer: number }[] = JSON.parse(fs.readFileSync(path.join(dir, 'quiz.json'), 'utf-8'));
        expect(quiz.length).toBe(20);
        expect(new Set(quiz.map((q) => q.question)).size).toBe(20);
        for (const q of quiz) {
          expect(new Set(q.options).size).toBe(4);
          expect(q.answer).toBeGreaterThanOrEqual(0);
          expect(q.answer).toBeLessThan(4);
        }
      });

      for (const file of files) {
        const lesson: Lesson = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));
        it(`${lesson.id}: 6 teori, praktik, skenario, cek pemahaman, ringkasan`, () => {
          const praktik = PRAKTIK[lesson.id] ?? [];
          expect(lesson.cards.map((c) => c.type)).toEqual([
            'theory', 'theory', 'theory', 'theory', 'theory', 'theory',
            ...praktik,
            'skenario', 'understanding_check', 'summary',
          ]);
          expect(lesson.runnable).toBe(false);
          const teori = lesson.cards.filter((c): c is TheoryCard => c.type === 'theory');
          expect(teori[1].content.startsWith('### Gampangnya begini')).toBe(true);
          expect(teori.some((t) => t.content.includes('### Kesalahan yang sering terjadi'))).toBe(true);
          expect(teori.reduce((n, t) => n + t.content.length, 0)).toBeGreaterThanOrEqual(2400);

          const sk = lesson.cards.find((c): c is SkenarioCard => c.type === 'skenario')!;
          expect(sk.judul.startsWith('Skenario: ')).toBe(true);
          expect(sk.langkah.length).toBeGreaterThanOrEqual(1);
          for (const l of sk.langkah) {
            expect(l.pilihan.length).toBe(3);
            expect(l.pilihan.filter((p) => p.terbaik).length).toBe(1);
            expect(new Set(l.pilihan.map((p) => p.teks)).size).toBe(3);
          }

          const cek = lesson.cards.find((c): c is UnderstandingCheckCard => c.type === 'understanding_check')!;
          expect(cek.questions.length).toBe(3);
          for (const q of cek.questions) {
            expect(new Set(q.options).size).toBe(4);
            expect(q.answer).toBeLessThan(q.options.length);
          }

          for (const t of lesson.cards.filter((c): c is PraktikTerminalCard => c.type === 'praktik_terminal')) {
            expect(t.langkah[0].otomatis).toBe(true);
            expect(t.langkah.filter((l) => !l.otomatis).length).toBeGreaterThanOrEqual(3);
          }
        });
      }
    }
  });
}

describe('Skenario: posisi pilihan terbaik tidak selalu sama', () => {
  it('pilihan terbaik tersebar di posisi pertama, kedua, dan ketiga', () => {
    const posisi = [0, 0, 0];
    for (const kelas of ['kerja-se', 'microservices']) {
      for (const f of fs.readdirSync(path.join(AKAR, kelas)).filter((n) => n.startsWith('modul-'))) {
        for (const file of fs.readdirSync(path.join(AKAR, kelas, f)).filter((n) => /^lesson-\d+\.json$/.test(n))) {
          const lesson: Lesson = JSON.parse(fs.readFileSync(path.join(AKAR, kelas, f, file), 'utf-8'));
          for (const c of lesson.cards) {
            if (c.type !== 'skenario') continue;
            for (const l of c.langkah) posisi[l.pilihan.findIndex((p) => p.terbaik)]++;
          }
        }
      }
    }
    const total = posisi.reduce((a, b) => a + b, 0);
    for (const n of posisi) expect(n / total).toBeGreaterThanOrEqual(0.15);
  });
});
