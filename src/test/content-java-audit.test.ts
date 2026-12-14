import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import type { Lesson, PraktikJavaCard } from '../types/schema';

/**
 * Permintaan Lingga 14 Des (Java Dasar, Proyek Todolist, Java OOP), sama seperti Kelas Excel:
 * arahan tugas biasa hanya berisi petunjuk dan letaknya, bukan kode lengkap. Kode lengkapnya baru
 * muncul di petunjuk (setelah hasilnya salah) dan di tombol Lihat jawabannya.
 */
const MODUL = ['module-01-dasar', 'module-01c-todolist', 'module-02-oop'];

/** Baris yang baru muncul di jawaban langkah ini (belum ada sama sekali di jawaban sebelumnya). */
const barisBaru = (sebelum: string, sesudah: string): string[] => {
  const lama = new Set(sebelum.split('\n').map((b) => b.trim()));
  return sesudah
    .split('\n')
    .map((b) => b.trim())
    .filter((b) => b.length >= 9 && !lama.has(b));
};

describe('Kelas Java: arahan tugas berupa petunjuk, bukan kode lengkap', () => {
  for (const modul of MODUL) {
    const dir = path.resolve(__dirname, '../../content/java', modul);
    const files = fs.readdirSync(dir).filter((f) => /^lesson-\d+\.json$/.test(f)).sort();

    for (const file of files) {
      const lesson: Lesson = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));
      const card = lesson.cards.find((c): c is PraktikJavaCard => c.type === 'praktik_java');
      if (!card) continue;

      it(`${lesson.id}: arahan tidak membocorkan baris kode baru, petunjuk memuat langkah lengkap`, () => {
        card.langkah.forEach((l, i) => {
          if (l.otomatis || l.tantangan) return;
          const sebelum = card.langkah[i - 1]?.jawaban ?? '';
          expect(l.arahan, `${file} tugas ${i}`).not.toContain('```');
          const baru = barisBaru(sebelum, l.jawaban);
          for (const b of baru) {
            expect(l.arahan.includes(b), `${file} tugas ${i} membocorkan: ${b}`).toBe(false);
          }
          // tugas yang menambah lebih dari satu baris kode wajib punya langkah lengkap di petunjuk
          if (baru.length >= 2) expect(l.petunjuk, `${file} tugas ${i}`).toContain('Kalau masih bingung, ini langkah lengkapnya:');
        });
      });
    }
  }
});

/** Baris kode dirapikan: spasi pinggir dibuang, baris kosong dibuang. */
const rapikan = (kode: string): string =>
  kode
    .split('\n')
    .map((b) => b.trim())
    .filter(Boolean)
    .join('\n');

describe('Kelas Java: soal tidak menyalin kode teori persis (14 Des)', () => {
  for (const modul of MODUL) {
    const dir = path.resolve(__dirname, '../../content/java', modul);
    const files = fs.readdirSync(dir).filter((f) => /^lesson-\d+\.json$/.test(f)).sort();

    for (const file of files) {
      const lesson: Lesson = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf-8'));
      it(`${lesson.id}: kode di soal cek dan pilihan ganda berbeda dari contoh teori`, () => {
        const teori: string[] = [];
        for (const c of lesson.cards) {
          if (c.type === 'theory') {
            for (const m of c.content.matchAll(/```[a-z ]*\n([\s\S]*?)```/g)) teori.push(rapikan(m[1]));
            for (const m of c.content.matchAll(/`([^`\n]+)`/g)) teori.push(rapikan(m[1]));
          }
          if (c.type === 'runnable') teori.push(rapikan(c.code));
        }
        const soal = lesson.cards.flatMap((c) =>
          c.type === 'understanding_check' ? c.questions : c.type === 'multiple_choice' ? [c] : []
        );
        for (const q of soal) {
          const kode = rapikan((q as { code?: string }).code ?? '');
          if (!kode) continue;
          expect(teori.some((t) => t.includes(kode)), `${file}: ${kode}`).toBe(false);
        }
      });
    }
  }
});
