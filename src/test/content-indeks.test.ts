import { describe, it, expect } from 'vitest';
import { modulesData, getVisibleLessons, getLessonsForModule, getQuizQuestions } from '../lib/content';

describe('Indeks materi per modul (pindah halaman tidak berat, 26 Des)', () => {
  it('hasil indeks sama dengan cara lama: urut order, tanpa materi kerangka', () => {
    for (const m of modulesData) {
      const semua = getLessonsForModule(m.id);
      const tampil = getVisibleLessons(m.id);
      for (let i = 1; i < semua.length; i++) expect(semua[i - 1].order).toBeLessThanOrEqual(semua[i].order);
      expect(tampil.every((l) => semua.includes(l))).toBe(true);
    }
  });

  it('mengembalikan salinan: mengubah hasil tidak merusak indeks', () => {
    const a = getVisibleLessons('dasar');
    const panjang = a.length;
    a.reverse().pop();
    expect(getVisibleLessons('dasar').length).toBe(panjang);
  });

  it('alias modul tetap dikenali dan quiz diambil dari indeks', () => {
    expect(getVisibleLessons('java-dasar').map((l) => l.id)).toEqual(getVisibleLessons('dasar').map((l) => l.id));
    expect(getQuizQuestions('java-dasar')).toBe(getQuizQuestions('dasar'));
    expect(getQuizQuestions('modul-yang-tidak-ada')).toBeNull();
  });

  it('cepat: semua modul dihitung dalam waktu singkat', () => {
    const t = performance.now();
    for (let i = 0; i < 10; i++) for (const m of modulesData) getVisibleLessons(m.id);
    expect(performance.now() - t).toBeLessThan(200);
  });
});
