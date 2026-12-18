/**
 * Kelas UI/UX & Product Designer (permintaan Lingga 18 Des).
 * Pola materi seperti Java revisi: teori -> cek pemahaman -> pilihan ganda -> praktik (skenario atau latihan
 * desain) -> tantangan -> ringkasan. Materi harus dibaca supaya soal dan latihan bisa dijawab.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { Card, Lesson, Module, QuizQuestion } from '../types/schema';
import { rasioKontras, pilihanLolos } from '../lib/latihanDesain';

const ROOT = path.resolve(__dirname, '../..');
const KELAS = path.join(ROOT, 'content/uiux');
const baca = <T,>(p: string): T => JSON.parse(fs.readFileSync(p, 'utf8')) as T;
const modules = baca<Module[]>(path.join(KELAS, 'modules.json'));
const folders = fs.readdirSync(KELAS).filter((f) => f.startsWith('modul-')).sort();
const PRAKTIK = ['skenario', 'pilih_desain', 'cari_masalah', 'susun_alur', 'kelompokkan', 'cek_kontras'];

function materi(folder: string): Lesson[] {
  return fs
    .readdirSync(path.join(KELAS, folder))
    .filter((f) => /^lesson-\d+\.json$/.test(f))
    .sort()
    .map((f) => baca<Lesson>(path.join(KELAS, folder, f)));
}

function gambarAda(src: string) {
  expect(src.startsWith('images/uiux/'), src).toBe(true);
  expect(fs.existsSync(path.join(ROOT, 'public', src)), src).toBe(true);
}

function soalPilihan(c: Card): { question: string; options: string[]; answer: number; explanation: string }[] {
  if (c.type === 'understanding_check') return c.questions;
  if (c.type === 'multiple_choice') return [c];
  return [];
}

describe('Kelas UI/UX: pendaftaran', () => {
  it('terdaftar di courses.json sebagai ready, modul berurutan 400+, prasyarat berantai', () => {
    const c = baca<{ id: string; status?: string }[]>(path.join(ROOT, 'content/courses.json')).find((x) => x.id === 'uiux');
    expect(c?.status).toBe('ready');
    expect(modules.length).toBe(folders.length);
    modules.forEach((m, i) => {
      expect(m.courseId).toBe('uiux');
      expect(m.order).toBe(400 + i);
      if (i > 0) expect(m.requires).toBe(modules[i - 1].id);
    });
  });

  it('urutan modul tidak bentrok dengan kelas lain', () => {
    const lain = fs
      .readdirSync(path.join(ROOT, 'content'))
      .filter((d) => d !== 'uiux' && fs.existsSync(path.join(ROOT, 'content', d, 'modules.json')))
      .flatMap((d) => baca<Module[]>(path.join(ROOT, 'content', d, 'modules.json')).map((m) => m.order));
    for (const m of modules) expect(lain).not.toContain(m.order);
  });
});

describe.each(folders.map((f, i) => [f, modules[i]] as const))('Kelas UI/UX %s', (folder, mod) => {
  const daftar = materi(folder);

  it('jumlah materi sesuai, id dan urutan rapi', () => {
    expect(daftar.length).toBe(mod.lessonCount);
    daftar.forEach((l, i) => {
      expect(l.id).toBe(`${mod.id}-${String(i + 1).padStart(2, '0')}`);
      expect(l.moduleId).toBe(mod.id);
      expect(l.order).toBe(i + 1);
      expect(l.runnable).toBe(false);
    });
  });

  it('quiz 20 soal, 4 pilihan unik, kunci tersebar, penjelasan ada', () => {
    const q = baca<QuizQuestion[]>(path.join(KELAS, folder, 'quiz.json'));
    expect(q.length).toBe(20);
    for (const s of q) {
      expect(new Set(s.options).size).toBe(4);
      expect(s.answer).toBeGreaterThanOrEqual(0);
      expect(s.answer).toBeLessThan(4);
      expect(s.explanation.length).toBeGreaterThan(10);
    }
    const posisi = new Set(q.map((s) => s.answer));
    expect(posisi.size).toBeGreaterThanOrEqual(3);
  });

  for (const l of daftar) {
    describe(l.id, () => {
      const jenis = l.cards.map((c) => c.type);

      it('urutan kartu: teori, cek pemahaman, pilihan ganda, praktik, tantangan, ringkasan', () => {
        const teori = jenis.findIndex((t) => t !== 'theory');
        expect(teori).toBeGreaterThanOrEqual(3);
        expect(jenis[teori]).toBe('understanding_check');
        expect(jenis[teori + 1]).toBe('multiple_choice');
        const sisa = jenis.slice(teori + 2, -1).filter((t) => t !== 'panduan_laptop');
        expect(sisa.length).toBe(2);
        for (const t of sisa) expect(PRAKTIK).toContain(t);
        expect(jenis[jenis.length - 1]).toBe('summary');
      });

      it('teori cukup panjang, gambar ada, tanpa judul templat "Masalahnya"/"Gampangnya begini" (permintaan Lingga 18 Des)', () => {
        const teori = l.cards.filter((c): c is Extract<Card, { type: 'theory' }> => c.type === 'theory');
        for (const c of teori) expect(c.content).not.toMatch(/###\s*(Masalahnya|Gampangnya)/);
        expect(teori.reduce((n, c) => n + c.content.length, 0)).toBeGreaterThan(1600);
        for (const c of teori) for (const m of c.content.matchAll(/!\[([^\]]+)\]\(([^)]+)\)/g)) gambarAda(m[2]);
        const ringkasan = l.cards[l.cards.length - 1] as Extract<Card, { type: 'summary' }>;
        expect(ringkasan.points.length).toBeGreaterThanOrEqual(3);
        expect(ringkasan.points.length).toBeLessThanOrEqual(5);
      });

      it('cek pemahaman 4 soal lulus 3; semua soal 4 pilihan unik dan kunci valid', () => {
        const cek = l.cards.find((c) => c.type === 'understanding_check') as Extract<Card, { type: 'understanding_check' }>;
        expect(cek.questions.length).toBe(4);
        expect(cek.minCorrect).toBe(3);
        for (const s of l.cards.flatMap(soalPilihan)) {
          expect(new Set(s.options).size, s.question).toBe(4);
          expect(s.options[s.answer], s.question).toBeTruthy();
          expect(s.explanation.length).toBeGreaterThan(10);
        }
      });

      it('soal tidak menyalin kalimat teori', () => {
        const teori = l.cards.filter((c) => c.type === 'theory').map((c) => (c as { content: string }).content).join('\n');
        for (const s of l.cards.flatMap(soalPilihan)) expect(teori.includes(s.question), s.question).toBe(false);
      });

      it('latihan desain dan skenario lengkap dan bisa diselesaikan', () => {
        for (const c of l.cards) {
          if (c.type === 'skenario') {
            for (const s of c.langkah) {
              expect(s.pilihan.length).toBeGreaterThanOrEqual(3);
              expect(s.pilihan.filter((p) => p.terbaik).length).toBe(1);
            }
          } else if (c.type === 'pilih_desain') {
            expect(c.pilihan.filter((p) => p.benar).length).toBe(1);
            for (const p of c.pilihan) gambarAda(p.gambar);
          } else if (c.type === 'cari_masalah') {
            gambarAda(c.gambar);
            expect(c.masalah.length).toBeGreaterThanOrEqual(2);
            c.masalah.forEach((m, i) => {
              expect(m.x).toBeGreaterThanOrEqual(0);
              expect(m.y).toBeGreaterThanOrEqual(0);
              expect(m.x + m.w).toBeLessThanOrEqual(100);
              expect(m.y + m.h).toBeLessThanOrEqual(100);
              // daerah tidak boleh bertumpuk, supaya satu ketukan tidak menemukan dua masalah
              c.masalah.slice(i + 1).forEach((n) => {
                const tumpuk = m.x < n.x + n.w && n.x < m.x + m.w && m.y < n.y + n.h && n.y < m.y + m.h;
                expect(tumpuk, `${m.judul} / ${n.judul}`).toBe(false);
              });
            });
          } else if (c.type === 'susun_alur') {
            expect(c.langkah.length).toBeGreaterThanOrEqual(4);
            expect(new Set(c.langkah).size).toBe(c.langkah.length);
          } else if (c.type === 'kelompokkan') {
            expect(new Set(c.item.map((x) => x.teks)).size).toBe(c.item.length);
            c.kelompok.forEach((_, g) => expect(c.item.some((x) => x.kelompok === g)).toBe(true));
            for (const x of c.item) expect(x.kelompok).toBeLessThan(c.kelompok.length);
          } else if (c.type === 'cek_kontras') {
            const lolos = pilihanLolos(c.pilihan, c.minimal);
            expect(lolos.length).toBeGreaterThan(0);
            expect(lolos.length).toBeLessThan(c.pilihan.length);
            for (const p of c.pilihan) expect(rasioKontras(p.warnaTeks, p.warnaLatar)).toBeGreaterThan(0);
          }
        }
      });
    });
  }
});

describe('Kelas UI/UX: jawaban benar tidak bisa ditebak dari panjangnya', () => {
  it('jawaban benar yang jauh lebih panjang (>1,25x pengecoh terpanjang) paling banyak 10% soal', () => {
    let semua = 0;
    let mencolok = 0;
    for (const f of folders) {
      const soal = [
        ...materi(f).flatMap((l) => l.cards.flatMap(soalPilihan)),
        ...baca<QuizQuestion[]>(path.join(KELAS, f, 'quiz.json')),
      ];
      for (const s of soal) {
        semua++;
        const lain = Math.max(...s.options.filter((_, i) => i !== s.answer).map((o) => o.length));
        if (s.options[s.answer].length > 1.25 * lain) mencolok++;
      }
    }
    expect(mencolok / semua).toBeLessThanOrEqual(0.1);
  });
});
