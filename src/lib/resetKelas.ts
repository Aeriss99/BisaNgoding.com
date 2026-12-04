import type { UserProgress } from '../types/schema';
import { modulesData, getLessonsForModule, checkModuleUnlocked } from './content';

/**
 * Reset progres satu kelas atau satu modul saja (materi, quiz, dan cek pemahaman).
 * XP, streak, sertifikat, latihan ulang, dan progres kelas/modul lain tidak disentuh.
 *
 * Waktu reset dicatat di progress.resetKelas[courseId] atau progress.resetModul[moduleId]. Saat progres
 * dari dua tempat digabung (perangkat lain atau cloud), data kelas/modul itu dari pihak yang belum tahu
 * reset tersebut dibuang, supaya materi lama tidak muncul kembali lewat penggabungan.
 *
 * Reset satu modul tidak mengunci modul sesudahnya: modul yang sedang terbuka di kelas itu dicatat di
 * progress.modulTetapTerbuka.
 */

interface IsiKelas {
  modul: Set<string>;
  materi: Set<string>;
}

const cache: Record<string, IsiKelas> = {};

/** Semua id modul dan id materi milik satu kelas. */
export function isiKelas(courseId: string): IsiKelas {
  if (cache[courseId]) return cache[courseId];
  const modul = new Set<string>();
  const materi = new Set<string>();
  for (const m of modulesData) {
    if ((m.courseId || 'java') !== courseId) continue;
    modul.add(m.id);
    for (const l of getLessonsForModule(m.id)) materi.add(l.id);
  }
  cache[courseId] = { modul, materi };
  return cache[courseId];
}

/** Buang data sekumpulan modul dan materi dari progres, tanpa mengubah catatan reset. */
function buangData(p: UserProgress, modul: Set<string>, materi: Set<string>): UserProgress {
  const quizScores = Object.fromEntries(Object.entries(p.quizScores || {}).filter(([id]) => !modul.has(id)));
  const moduleStatus = Object.fromEntries(Object.entries(p.moduleStatus || {}).filter(([id]) => !modul.has(id)));
  return {
    ...p,
    completedLessons: (p.completedLessons || []).filter((id) => !materi.has(id)),
    passedChecks: (p.passedChecks || []).filter((id) => !materi.has(id)),
    quizScores,
    moduleStatus,
  };
}

/** Buang data satu kelas, termasuk catatan modul yang tetap terbuka di kelas itu. */
function buangDataKelas(p: UserProgress, courseId: string): UserProgress {
  const { modul, materi } = isiKelas(courseId);
  const hasil = buangData(p, modul, materi);
  if (p.modulTetapTerbuka) hasil.modulTetapTerbuka = p.modulTetapTerbuka.filter((id) => !modul.has(id));
  return hasil;
}

function buangDataModul(p: UserProgress, moduleId: string): UserProgress {
  return buangData(p, new Set([moduleId]), new Set(getLessonsForModule(moduleId).map((l) => l.id)));
}

/** Reset satu kelas sekarang. */
export function resetSatuKelas(p: UserProgress, courseId: string, waktu: string = new Date().toISOString()): UserProgress {
  return {
    ...buangDataKelas(p, courseId),
    resetKelas: { ...(p.resetKelas || {}), [courseId]: waktu },
  };
}

/**
 * Reset satu modul sekarang. Modul yang saat ini terbuka di kelas yang sama (dinilai tanpa "buka semua")
 * dicatat supaya tetap terbuka walaupun modul ini kosong lagi.
 */
export function resetSatuModul(p: UserProgress, moduleId: string, waktu: string = new Date().toISOString()): UserProgress {
  const mod = modulesData.find((m) => m.id === moduleId);
  if (!mod) return p;
  const courseId = mod.courseId || 'java';
  const nilai = { ...p, unlockAll: false };
  const terbuka = modulesData
    .filter((m) => (m.courseId || 'java') === courseId && m.status !== 'draft' && checkModuleUnlocked(m, nilai))
    .map((m) => m.id);
  return {
    ...buangDataModul(p, moduleId),
    resetModul: { ...(p.resetModul || {}), [moduleId]: waktu },
    modulTetapTerbuka: Array.from(new Set([...(p.modulTetapTerbuka || []), ...terbuka])),
  };
}

/** Gabungan catatan reset: waktu paling baru untuk setiap kelas. */
export function gabungResetKelas(a: Record<string, string> = {}, b: Record<string, string> = {}): Record<string, string> {
  const hasil: Record<string, string> = { ...a };
  for (const [k, w] of Object.entries(b)) {
    if (!hasil[k] || w > hasil[k]) hasil[k] = w;
  }
  return hasil;
}

/**
 * Sebelum dua progres digabung: buang data kelas yang sudah di-reset dari pihak yang belum tahu
 * reset terbarunya. Pihak yang sudah tahu tetap membawa materi yang diselesaikan setelah reset.
 */
export function sesuaikanResetKelas(local: UserProgress, cloud: UserProgress): {
  local: UserProgress;
  cloud: UserProgress;
  resetKelas: Record<string, string>;
  resetModul: Record<string, string>;
} {
  const resetKelas = gabungResetKelas(local.resetKelas, cloud.resetKelas);
  const resetModul = gabungResetKelas(local.resetModul, cloud.resetModul);
  let l = local;
  let c = cloud;
  for (const [courseId, waktu] of Object.entries(resetKelas)) {
    if ((l.resetKelas?.[courseId] || '') < waktu) l = buangDataKelas(l, courseId);
    if ((c.resetKelas?.[courseId] || '') < waktu) c = buangDataKelas(c, courseId);
  }
  for (const [moduleId, waktu] of Object.entries(resetModul)) {
    if ((l.resetModul?.[moduleId] || '') < waktu) l = buangDataModul(l, moduleId);
    if ((c.resetModul?.[moduleId] || '') < waktu) c = buangDataModul(c, moduleId);
  }
  return { local: l, cloud: c, resetKelas, resetModul };
}
