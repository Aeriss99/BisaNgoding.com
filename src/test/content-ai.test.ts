/**
 * Kelas AI & Vibe Coding (V1, permintaan Lingga 19-21 Des).
 * Pola materi seperti Kelas UI/UX: teori -> cek pemahaman -> pilihan ganda -> dua praktik (skenario, latihan,
 * atau tantangan HTML) -> ringkasan, dengan kartu Coba di Laptop boleh di antaranya.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { Card, Lesson, Module, QuizQuestion } from '../types/schema';
import { labelKartu } from '../lib/materi';
import { checkHtmlChallenge } from '../lib/htmlChallenge';

const ROOT = path.resolve(__dirname, '../..');
const KELAS = path.join(ROOT, 'content/ai');
const baca = <T,>(p: string): T => JSON.parse(fs.readFileSync(p, 'utf8')) as T;
const modules = baca<Module[]>(path.join(KELAS, 'modules.json'));
const folders = fs.readdirSync(KELAS).filter((f) => f.startsWith('modul-')).sort();
const PRAKTIK = ['skenario', 'cari_masalah', 'susun_alur', 'kelompokkan', 'code_challenge', 'fill_blank'];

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

describe('Kelas AI: pendaftaran', () => {
  it('terdaftar sebagai ready, modul berurutan 500+, prasyarat berantai', () => {
    const c = baca<{ id: string; status?: string; language: string }[]>(path.join(ROOT, 'content/courses.json')).find((x) => x.id === 'ai');
    expect(c?.status).toBe('ready');
    expect(c?.language).toBe('ai');
    expect(modules.length).toBe(folders.length);
    modules.forEach((m, i) => {
      expect(m.courseId).toBe('ai');
      expect(m.order).toBe(500 + i);
      if (i > 0) expect(m.requires).toBe(modules[i - 1].id);
    });
  });

  it('urutan modul tidak bentrok dengan kelas lain', () => {
    const lain = fs
      .readdirSync(path.join(ROOT, 'content'))
      .filter((d) => d !== 'ai' && fs.existsSync(path.join(ROOT, 'content', d, 'modules.json')))
      .flatMap((d) => baca<Module[]>(path.join(ROOT, 'content', d, 'modules.json')).map((m) => m.order));
    for (const m of modules) expect(lain).not.toContain(m.order);
  });

  it('latihan bergaya desain berlabel LATIHAN di kelas AI, tetap LATIHAN DESAIN di UI/UX', () => {
    expect(labelKartu('kelompokkan', 'ai')).toBe('LATIHAN');
    expect(labelKartu('cari_masalah', 'ai')).toBe('LATIHAN');
    expect(labelKartu('kelompokkan', 'uiux')).toBe('LATIHAN DESAIN');
    expect(labelKartu('skenario', 'ai')).toBe('SKENARIO KERJA');
  });
});

describe.each(folders.map((f, i) => [f, modules[i]] as const))('Kelas AI %s', (folder, mod) => {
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

      it('urutan kartu: teori, cek pemahaman, pilihan ganda, dua atau tiga praktik, ringkasan', () => {
        const teori = jenis.findIndex((t) => t !== 'theory');
        expect(teori).toBeGreaterThanOrEqual(3);
        expect(jenis[teori]).toBe('understanding_check');
        expect(jenis[teori + 1]).toBe('multiple_choice');
        const sisa = jenis.slice(teori + 2, -1).filter((t) => t !== 'panduan_laptop');
        expect(sisa.length).toBeGreaterThanOrEqual(2);
        expect(sisa.length).toBeLessThanOrEqual(3);
        for (const t of sisa) expect(PRAKTIK).toContain(t);
        expect(jenis[jenis.length - 1]).toBe('summary');
      });

      it('teori cukup panjang dan gambarnya ada', () => {
        const teori = l.cards.filter((c): c is Extract<Card, { type: 'theory' }> => c.type === 'theory');
        expect(teori.reduce((n, c) => n + c.content.length, 0)).toBeGreaterThan(1600);
        for (const c of teori) for (const m of c.content.matchAll(/!\[([^\]]+)\]\(([^)]+)\)/g)) {
          expect(m[2].startsWith('images/ai/')).toBe(true);
          expect(fs.existsSync(path.join(ROOT, 'public', m[2])), m[2]).toBe(true);
        }
      });

      it('soal tidak menyalin kalimat teori', () => {
        const teori = l.cards.filter((c) => c.type === 'theory').map((c) => (c as { content: string }).content).join('\n');
        for (const s of l.cards.flatMap(soalPilihan)) expect(teori.includes(s.question), s.question).toBe(false);
      });

      it('praktik lengkap dan bisa diselesaikan', () => {
        for (const c of l.cards) {
          if (c.type === 'skenario') {
            for (const s of c.langkah) {
              expect(s.pilihan.length).toBeGreaterThanOrEqual(3);
              expect(s.pilihan.filter((p) => p.terbaik).length).toBe(1);
            }
          } else if (c.type === 'cari_masalah') {
            expect(c.gambar.startsWith('images/ai/')).toBe(true);
            expect(fs.existsSync(path.join(ROOT, 'public', c.gambar))).toBe(true);
            c.masalah.forEach((m, i) => {
              expect(m.x + m.w).toBeLessThanOrEqual(100);
              expect(m.y + m.h).toBeLessThanOrEqual(100);
              c.masalah.slice(i + 1).forEach((n) => {
                const tumpuk = m.x < n.x + n.w && n.x < m.x + m.w && m.y < n.y + n.h && n.y < m.y + m.h;
                expect(tumpuk, `${m.judul} / ${n.judul}`).toBe(false);
              });
            });
          } else if (c.type === 'susun_alur') {
            expect(c.langkah.length).toBeGreaterThanOrEqual(4);
          } else if (c.type === 'kelompokkan') {
            c.kelompok.forEach((_, g) => expect(c.item.some((x) => x.kelompok === g)).toBe(true));
          } else if (c.type === 'fill_blank') {
            expect(c.code.split('___').length - 1).toBe(c.answers.length);
            for (const a of c.answers) expect(a.trim().length).toBeGreaterThan(0);
          } else if (c.type === 'code_challenge') {
            // Tantangan HTML hanya di modul berbahasa html; jawaban contoh lulus, kode awal belum lulus.
            expect(mod.language).toBe('html');
            expect(c.htmlChecks?.length).toBeGreaterThan(0);
            expect(checkHtmlChallenge(c.solution ?? '', c).passed).toBe(true);
            expect(checkHtmlChallenge(c.starterCode, c).passed).toBe(false);
          }
        }
      });
    });
  }
});

describe('Kelas AI: jawaban benar tidak bisa ditebak dari panjangnya', () => {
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

describe('Kelas AI: prompt utuh dan memakai Claude (permintaan Lingga 25 Des)', () => {
  const semuaTeori = (folder: string, nomor: number) =>
    materi(folder)[nomor - 1].cards.filter((c) => c.type === 'theory').map((c) => (c as { content: string }).content).join('\n');

  it('Modul 2 materi 7 mengenalkan tanda-tanda prompt dengan preview', () => {
    const t = semuaTeori('modul-02-prompt', 7);
    for (const tanda of ['`## Judul`', '`- teks`', '`**teks**`']) expect(t).toContain(tanda);
    expect(t).toMatch(/```+prompt\n## Tujuan/);
  });

  it('Modul 5 punya materi memakai Claude dengan benar (materi 7-12), Modul 6 punya templat prompt instruksi', () => {
    expect(materi('modul-05-claude').length).toBeGreaterThanOrEqual(12);
    expect(semuaTeori('modul-05-claude', 11)).toContain('git diff');
    expect(semuaTeori('modul-06-prompt-kode', 7)).toMatch(/```+prompt\n## Tujuan/);
  });

  it('blok prompt tidak memakai ___ (di preview menjadi garis); isian kosong ditulis [dalam kurung siku]', () => {
    for (const f of folders)
      for (const l of materi(f))
        for (const c of l.cards)
          if (c.type === 'theory')
            for (const m of c.content.matchAll(/(`{3,})prompt\n([\s\S]*?)\1/g)) expect(m[2], l.id).not.toMatch(/^\s*_{3,}\s*$/m);
  });
});
