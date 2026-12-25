/**
 * Kelas React Native (permintaan Lingga 25 Des).
 * Pola audit Java 14 Des dengan praktik di laptop: teori -> cek pemahaman (4 soal, lulus 3) -> pilihan ganda
 * -> Coba di Laptop -> tantangan (isian ___ yang dinilai situs) -> ringkasan. Setiap modul punya quiz 20 soal.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { Card, Lesson, Module, QuizQuestion } from '../types/schema';

const ROOT = path.resolve(__dirname, '../..');
const KELAS = path.join(ROOT, 'content/react-native');
const baca = <T,>(p: string): T => JSON.parse(fs.readFileSync(p, 'utf8')) as T;
const modules = baca<Module[]>(path.join(KELAS, 'modules.json'));
const folders = fs.readdirSync(KELAS).filter((f) => f.startsWith('modul-')).sort();

function materi(folder: string): Lesson[] {
  return fs
    .readdirSync(path.join(KELAS, folder))
    .filter((f) => /^lesson-\d+\.json$/.test(f))
    .sort()
    .map((f) => baca<Lesson>(path.join(KELAS, folder, f)));
}

function soalPilihan(c: Card): { question: string; options: string[]; answer: number; explanation: string }[] {
  if (c.type === 'understanding_check') return c.questions;
  if (c.type === 'multiple_choice') return [c];
  return [];
}

describe('Kelas React Native: pendaftaran', () => {
  it('terdaftar sebagai ready, modul berurutan 540+, prasyarat berantai', () => {
    const c = baca<{ id: string; status?: string; language: string }[]>(path.join(ROOT, 'content/courses.json')).find((x) => x.id === 'react-native');
    expect(c?.status).toBe('ready');
    expect(c?.language).toBe('react-native');
    expect(modules.length).toBe(folders.length);
    modules.forEach((m, i) => {
      expect(m.courseId).toBe('react-native');
      expect(m.order).toBe(540 + i);
      if (i > 0) expect(m.requires).toBe(modules[i - 1].id);
    });
  });

  it('urutan modul tidak bentrok dengan kelas lain', () => {
    const lain = fs
      .readdirSync(path.join(ROOT, 'content'))
      .filter((d) => d !== 'react-native' && fs.existsSync(path.join(ROOT, 'content', d, 'modules.json')))
      .flatMap((d) => baca<Module[]>(path.join(ROOT, 'content', d, 'modules.json')).map((m) => m.order));
    for (const m of modules) expect(lain).not.toContain(m.order);
  });
});

describe.each(folders.map((f, i) => [f, modules[i]] as const))('Kelas React Native %s', (folder, mod) => {
  const daftar = materi(folder);

  it('jumlah materi sesuai, id dan urutan rapi', () => {
    expect(daftar.length).toBe(mod.lessonCount);
    daftar.forEach((l, i) => {
      expect(l.id).toBe(`${mod.id}-${String(i + 1).padStart(2, '0')}`);
      expect(l.moduleId).toBe(mod.id);
      expect(l.order).toBe(i + 1);
    });
  });

  it('quiz 20 soal, 4 pilihan unik, kunci tersebar, penjelasan ada', () => {
    const q = baca<QuizQuestion[]>(path.join(KELAS, folder, 'quiz.json'));
    expect(q.length).toBe(20);
    for (const s of q) {
      expect(new Set(s.options).size).toBe(4);
      expect(s.explanation.length).toBeGreaterThan(10);
    }
    expect(new Set(q.map((s) => s.answer)).size).toBeGreaterThanOrEqual(3);
  });

  for (const l of daftar) {
    describe(l.id, () => {
      const jenis = l.cards.map((c) => c.type);

      it('urutan kartu: teori, cek pemahaman, pilihan ganda, Coba di Laptop, tantangan, ringkasan', () => {
        const awal = jenis.findIndex((t) => t !== 'theory');
        expect(awal).toBeGreaterThanOrEqual(3);
        expect(jenis.slice(awal)).toEqual(['understanding_check', 'multiple_choice', 'panduan_laptop', 'fill_blank', 'summary']);
      });

      it('cek pemahaman 4 soal, lulus 3, dengan penjelasan ulang', () => {
        const c = l.cards.find((x) => x.type === 'understanding_check');
        if (c?.type !== 'understanding_check') throw new Error('tidak ada cek');
        expect(c.questions.length).toBe(4);
        expect(c.minCorrect).toBe(3);
        for (const q of c.questions) expect((q as { remedial?: string }).remedial?.length ?? 0).toBeGreaterThan(20);
      });

      it('teori cukup panjang, soal tidak menyalin kalimat teori', () => {
        const teori = l.cards.filter((c) => c.type === 'theory').map((c) => (c as { content: string }).content).join('\n');
        expect(teori.length).toBeGreaterThan(1600);
        for (const s of l.cards.flatMap(soalPilihan)) expect(teori.includes(s.question), s.question).toBe(false);
      });

      it('Coba di Laptop punya syarat dan langkah; tantangan punya tujuan, ___, hasil, dan penjelasan', () => {
        for (const c of l.cards) {
          if (c.type === 'panduan_laptop') {
            expect(c.judul.startsWith('Coba di Laptop: ')).toBe(true);
            expect(c.syarat.length).toBeGreaterThan(0);
            expect(c.langkah.length).toBeGreaterThanOrEqual(3);
          } else if (c.type === 'fill_blank') {
            expect(c.tantangan).toBe(true);
            expect(c.question?.length ?? 0).toBeGreaterThan(10);
            expect(c.code.split('___').length - 1).toBe(c.answers.length);
            expect(c.hasil?.length ?? 0).toBeGreaterThan(0);
            expect(c.kenapa?.length ?? 0).toBeGreaterThan(20);
          }
        }
      });
    });
  }
});

describe('Kelas React Native: jawaban benar tidak bisa ditebak dari panjangnya', () => {
  it('jawaban benar yang jauh lebih panjang (>1,25x pengecoh terpanjang) paling banyak 10% soal', () => {
    let semua = 0;
    let mencolok = 0;
    for (const f of folders) {
      const soal = [...materi(f).flatMap((l) => l.cards.flatMap(soalPilihan)), ...baca<QuizQuestion[]>(path.join(KELAS, f, 'quiz.json'))];
      for (const s of soal) {
        semua++;
        const lain = Math.max(...s.options.filter((_, i) => i !== s.answer).map((o) => o.length));
        if (s.options[s.answer].length > 1.25 * lain) mencolok++;
      }
    }
    expect(mencolok / semua).toBeLessThanOrEqual(0.1);
  });
});
