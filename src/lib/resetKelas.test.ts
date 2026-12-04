import { describe, it, expect } from 'vitest';
import type { UserProgress } from '../types/schema';
import { isiKelas, resetSatuKelas, resetSatuModul, sesuaikanResetKelas } from './resetKelas';
import { modulesData, getLessonsForModule, checkModuleUnlocked } from './content';
import { mergeProgress } from './cloudProgress';

const php = isiKelas('php');
const git = isiKelas('git');
const phpMateri = [...php.materi].slice(0, 3);
const gitMateri = [...git.materi].slice(0, 2);
const phpModul = [...php.modul][0];
const gitModul = [...git.modul][0];

function progres(isi: Partial<UserProgress> = {}): UserProgress {
  return {
    completedLessons: [...phpMateri, ...gitMateri],
    passedChecks: [phpMateri[0], gitMateri[0]],
    moduleStatus: { [phpModul]: 'completed', [gitModul]: 'unlocked' },
    quizScores: { [phpModul]: { score: 90, passed: true }, [gitModul]: { score: 80, passed: true } },
    xp: 500,
    streak: 4,
    streakDate: '2026-11-19',
    lastActiveDate: '2026-11-19',
    latihanUlang: {},
    ...isi,
  };
}

describe('reset per kelas', () => {
  it('isiKelas memuat modul dan materi kelas yang benar', () => {
    expect(php.modul.size).toBeGreaterThan(0);
    expect(php.materi.size).toBeGreaterThan(0);
    for (const id of git.materi) expect(php.materi.has(id)).toBe(false);
  });

  it('hanya menghapus materi, quiz, cek pemahaman, dan status modul kelas itu', () => {
    const hasil = resetSatuKelas(progres(), 'php', '2026-11-19T10:00:00.000Z');
    expect(hasil.completedLessons).toEqual(gitMateri);
    expect(hasil.passedChecks).toEqual([gitMateri[0]]);
    expect(hasil.quizScores).toEqual({ [gitModul]: { score: 80, passed: true } });
    expect(hasil.moduleStatus).toEqual({ [gitModul]: 'unlocked' });
    expect(hasil.xp).toBe(500);
    expect(hasil.streak).toBe(4);
    expect(hasil.resetKelas).toEqual({ php: '2026-11-19T10:00:00.000Z' });
  });

  it('penggabungan dengan cloud lama tidak memunculkan lagi materi kelas yang di-reset', () => {
    const lokal = resetSatuKelas(progres(), 'php', '2026-11-19T10:00:00.000Z');
    const cloud = progres();
    const gabung = mergeProgress(lokal, cloud);
    for (const id of phpMateri) expect(gabung.completedLessons).not.toContain(id);
    expect(gabung.quizScores[phpModul]).toBeUndefined();
    for (const id of gitMateri) expect(gabung.completedLessons).toContain(id);
    expect(gabung.resetKelas).toEqual({ php: '2026-11-19T10:00:00.000Z' });
    // Arah sebaliknya: perangkat lama (lokal) bertemu cloud yang sudah di-reset.
    const gabung2 = mergeProgress(cloud, lokal);
    for (const id of phpMateri) expect(gabung2.completedLessons).not.toContain(id);
  });

  it('materi yang diselesaikan setelah reset tetap tersimpan', () => {
    const lokal = resetSatuKelas(progres(), 'php', '2026-11-19T10:00:00.000Z');
    const lanjut = { ...lokal, completedLessons: [...lokal.completedLessons, phpMateri[0]] };
    const cloud = { ...lokal };
    const gabung = mergeProgress(lanjut, cloud);
    expect(gabung.completedLessons).toContain(phpMateri[0]);
  });

  it('reset yang lebih baru menang saat dua perangkat sama-sama pernah reset', () => {
    const a = resetSatuKelas(progres(), 'php', '2026-11-18T10:00:00.000Z');
    const aLanjut = { ...a, completedLessons: [...a.completedLessons, phpMateri[1]] };
    const b = resetSatuKelas(progres(), 'php', '2026-11-19T10:00:00.000Z');
    const { local, resetKelas } = sesuaikanResetKelas(aLanjut, b);
    expect(local.completedLessons).not.toContain(phpMateri[1]);
    expect(resetKelas.php).toBe('2026-11-19T10:00:00.000Z');
  });
});

describe('reset per modul', () => {
  // Kelas git: semua materi dan quiz modul 1 dan 2 selesai, jadi modul 3 terbuka.
  const modulGit = modulesData
    .filter((m) => (m.courseId || 'java') === 'git' && m.status !== 'draft')
    .sort((a, b) => a.order - b.order);
  const [m1, m2, m3] = modulGit;
  const materi = (id: string) => getLessonsForModule(id).map((l) => l.id);

  function progresGit(): UserProgress {
    return progres({
      completedLessons: [...materi(m1.id), ...materi(m2.id), materi(m3.id)[0], ...phpMateri],
      passedChecks: [materi(m1.id)[0], materi(m2.id)[0], phpMateri[0]],
      moduleStatus: {},
      quizScores: { [m1.id]: { score: 90, passed: true }, [m2.id]: { score: 85, passed: true }, [phpModul]: { score: 90, passed: true } },
    });
  }

  it('hanya menghapus materi, cek pemahaman, dan quiz modul itu', () => {
    const hasil = resetSatuModul(progresGit(), m1.id, '2026-12-04T10:00:00.000Z');
    for (const id of materi(m1.id)) expect(hasil.completedLessons).not.toContain(id);
    expect(hasil.passedChecks).not.toContain(materi(m1.id)[0]);
    expect(hasil.quizScores[m1.id]).toBeUndefined();
    for (const id of materi(m2.id)) expect(hasil.completedLessons).toContain(id);
    expect(hasil.completedLessons).toContain(phpMateri[0]);
    expect(hasil.quizScores[m2.id]).toEqual({ score: 85, passed: true });
    expect(hasil.xp).toBe(500);
    expect(hasil.resetModul).toEqual({ [m1.id]: '2026-12-04T10:00:00.000Z' });
  });

  it('modul sesudahnya tetap terbuka', () => {
    const sebelum = progresGit();
    expect(checkModuleUnlocked(m3, sebelum)).toBe(true);
    const hasil = resetSatuModul(sebelum, m1.id);
    expect(checkModuleUnlocked(m2, hasil)).toBe(true);
    expect(checkModuleUnlocked(m3, hasil)).toBe(true);
    // Tanpa catatan modulTetapTerbuka, modul 2 akan terkunci lagi.
    expect(checkModuleUnlocked(m2, { ...hasil, modulTetapTerbuka: [] })).toBe(false);
  });

  it('"buka semua" tidak ikut membuat semua modul tetap terbuka', () => {
    const hasil = resetSatuModul({ ...progres(), unlockAll: true }, m1.id);
    expect(hasil.modulTetapTerbuka).not.toContain(modulGit[modulGit.length - 1].id);
  });

  it('penggabungan dengan cloud lama tidak memunculkan lagi materi modul yang di-reset', () => {
    const lokal = resetSatuModul(progresGit(), m1.id, '2026-12-04T10:00:00.000Z');
    const cloud = progresGit();
    for (const gabung of [mergeProgress(lokal, cloud), mergeProgress(cloud, lokal)]) {
      for (const id of materi(m1.id)) expect(gabung.completedLessons).not.toContain(id);
      expect(gabung.quizScores[m1.id]).toBeUndefined();
      for (const id of materi(m2.id)) expect(gabung.completedLessons).toContain(id);
      expect(gabung.resetModul).toEqual({ [m1.id]: '2026-12-04T10:00:00.000Z' });
      expect(checkModuleUnlocked(m3, gabung)).toBe(true);
    }
  });

  it('materi modul yang diselesaikan setelah reset tetap tersimpan saat digabung', () => {
    const lokal = resetSatuModul(progresGit(), m1.id, '2026-12-04T10:00:00.000Z');
    const lanjut = { ...lokal, completedLessons: [...lokal.completedLessons, materi(m1.id)[0]] };
    expect(mergeProgress(lanjut, lokal).completedLessons).toContain(materi(m1.id)[0]);
  });

  it('reset kelas menghapus catatan modul yang tetap terbuka di kelas itu', () => {
    const hasil = resetSatuKelas(resetSatuModul(progresGit(), m1.id), 'git');
    expect(hasil.modulTetapTerbuka).toEqual([]);
    expect(checkModuleUnlocked(m2, hasil)).toBe(false);
  });
});
