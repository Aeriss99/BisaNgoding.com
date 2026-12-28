/**
 * Kelas Struktur Proyek & Penamaan File (permintaan Lingga 28 Des).
 * Setiap materi 12 kartu: 4 teori -> cek pemahaman (4 soal, lulus 3) -> pilihan ganda -> kelompokkan -> isian
 * -> praktik terminal -> Coba di Laptop -> tantangan cari masalah -> ringkasan. Setiap modul punya quiz 20 soal.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { Card, Lesson, Module, QuizQuestion } from '../types/schema';

const ROOT = path.resolve(__dirname, '../..');
const KELAS = path.join(ROOT, 'content/struktur-proyek');
const baca = <T,>(p: string): T => JSON.parse(fs.readFileSync(p, 'utf8')) as T;
const modules = baca<Module[]>(path.join(KELAS, 'modules.json'));
const folders = fs.readdirSync(KELAS).filter((f) => f.startsWith('modul-')).sort();
const URUTAN = [
  'theory', 'theory', 'theory', 'theory', 'understanding_check', 'multiple_choice', 'kelompokkan', 'fill_blank',
  'praktik_terminal', 'panduan_laptop', 'cari_masalah', 'summary',
];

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

describe('Kelas Struktur Proyek: pendaftaran', () => {
  it('terdaftar sebagai ready, 13 modul berurutan 600+, prasyarat berantai', () => {
    const c = baca<{ id: string; status?: string; language: string }[]>(path.join(ROOT, 'content/courses.json')).find((x) => x.id === 'struktur-proyek');
    expect(c?.status).toBe('ready');
    expect(c?.language).toBe('struktur-proyek');
    expect(modules.length).toBe(13);
    expect(modules.length).toBe(folders.length);
    modules.forEach((m, i) => {
      expect(m.courseId).toBe('struktur-proyek');
      expect(m.order).toBe(600 + i);
      if (i > 0) expect(m.requires).toBe(modules[i - 1].id);
    });
  });

  it('urutan modul tidak bentrok dengan kelas lain', () => {
    const lain = fs
      .readdirSync(path.join(ROOT, 'content'))
      .filter((d) => d !== 'struktur-proyek' && fs.existsSync(path.join(ROOT, 'content', d, 'modules.json')))
      .flatMap((d) => baca<Module[]>(path.join(ROOT, 'content', d, 'modules.json')).map((m) => m.order));
    for (const m of modules) expect(lain).not.toContain(m.order);
  });
});

describe.each(folders.map((f, i) => [f, modules[i]] as const))('Kelas Struktur Proyek %s', (folder, mod) => {
  const daftar = materi(folder);

  it('jumlah materi sesuai, id dan urutan rapi', () => {
    expect(daftar.length).toBe(mod.lessonCount);
    expect(daftar.length).toBeGreaterThanOrEqual(3);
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
      expect(s.answer).toBeGreaterThanOrEqual(0);
      expect(s.answer).toBeLessThan(4);
      expect(s.explanation.length).toBeGreaterThan(12);
    }
    expect(new Set(q.map((s) => s.answer)).size).toBeGreaterThanOrEqual(3);
  });

  for (const l of daftar) {
    describe(l.id, () => {
      it('urutan 12 kartu sesuai pola kelas', () => {
        expect(l.cards.map((c) => c.type)).toEqual(URUTAN);
      });

      it('cek pemahaman 4 soal, lulus 3, dengan penjelasan ulang', () => {
        const c = l.cards.find((x) => x.type === 'understanding_check');
        if (c?.type !== 'understanding_check') throw new Error('tidak ada cek');
        expect(c.questions.length).toBe(4);
        expect(c.minCorrect).toBe(3);
        for (const q of c.questions) {
          expect(new Set(q.options).size).toBe(4);
          expect((q as { remedial?: string }).remedial?.length ?? 0).toBeGreaterThan(20);
        }
      });

      it('teori cukup panjang, soal tidak menyalin kalimat teori, soal tanpa tanda kode', () => {
        const teori = l.cards.filter((c) => c.type === 'theory').map((c) => (c as { content: string }).content).join('\n');
        expect(teori.length).toBeGreaterThan(1400);
        for (const s of l.cards.flatMap(soalPilihan)) {
          expect(teori.includes(s.question), s.question).toBe(false);
          expect(s.question.includes('`') || s.options.some((o) => o.includes('`'))).toBe(false);
        }
      });

      it('latihan, isian, terminal, laptop, dan tantangan lengkap', () => {
        for (const c of l.cards) {
          if (c.type === 'kelompokkan') {
            expect(c.kelompok.length).toBeGreaterThanOrEqual(2);
            expect(c.item.length).toBeGreaterThanOrEqual(3);
            for (const it of c.item) expect(it.kelompok).toBeLessThan(c.kelompok.length);
            for (let k = 0; k < c.kelompok.length; k++) expect(c.item.some((it) => it.kelompok === k)).toBe(true);
          } else if (c.type === 'fill_blank') {
            expect(c.code.split('___').length - 1).toBe(c.answers.length);
          } else if (c.type === 'praktik_terminal') {
            expect(c.langkah[0].otomatis).toBe(true);
            expect(c.langkah.filter((x) => !x.otomatis).length).toBeGreaterThanOrEqual(2);
            expect(c.langkah.filter((x) => x.otomatis).length).toBe(1);
            // prompt pendek supaya kotak ketik tetap terlihat di HP
            for (const f of [c.folder, ...c.langkah.map((x) => x.folderBaru).filter(Boolean)]) expect((f as string).length).toBeLessThanOrEqual(20);
            for (const x of c.langkah) expect(x.terima.length).toBeGreaterThan(0);
          } else if (c.type === 'panduan_laptop') {
            expect(c.judul.startsWith('Coba di Laptop: ')).toBe(true);
            expect(c.syarat.length).toBeGreaterThan(0);
            expect(c.langkah.length).toBeGreaterThanOrEqual(3);
          } else if (c.type === 'cari_masalah') {
            expect(c.pertanyaan.startsWith('**Tantangan:**')).toBe(true);
            expect(fs.existsSync(path.join(ROOT, 'public', c.gambar))).toBe(true);
            expect(c.masalah.length).toBe(3);
            for (const m of c.masalah) {
              expect(m.x + m.w).toBeLessThanOrEqual(100);
              expect(m.y + m.h).toBeLessThanOrEqual(100);
            }
          }
        }
      });
    });
  }
});

describe('Kelas Struktur Proyek: jawaban benar tidak bisa ditebak dari panjangnya', () => {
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
