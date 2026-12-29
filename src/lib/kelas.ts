import type { Course, Lesson, Module, UserProgress } from '../types/schema';
import { coursesData, modulesData, getVisibleLessons, getQuizQuestions, checkModuleUnlocked, syaratAkhir } from './content';
import { pemakaianKelas } from './jalur';
import { t } from '../i18n';

export type StatusModul = 'selesai' | 'sedang' | 'terbuka' | 'terkunci';
export type StatusMateri = 'selesai' | 'sekarang' | 'belum';
export type StatusQuiz = 'tidak-ada' | 'terkunci' | 'siap' | 'gagal' | 'lulus';
export interface MateriKelas { lesson: Lesson; nomor: string; status: StatusMateri; bisaDibuka: boolean }
export interface ModulKelas { mod: Module; nomor: number; status: StatusModul; materi: MateriKelas[]; jumlahMateri: number; jumlahSelesai: number; menit: number; quiz: StatusQuiz; skorQuiz?: number; syaratJudul?: string }
export interface LanjutKelas { keterangan: string; url: string }
export interface RingkasanKelas { course: Course; modul: ModulKelas[]; totalMateri: number; totalSelesai: number; persen: number; totalMenit: number; lanjut: LanjutKelas | null }

function teksSyaratAkhir(mod: Module, progress: UserProgress): string {
  const s = syaratAkhir(mod, progress);
  const min = mod.syaratAkhir?.rataQuizMinimal ?? 0;
  const bagian = [];
  if (s.modulBelum > 0) bagian.push(t('req.otherModules', { n: s.modulBelum }));
  if (s.rataQuiz < min) bagian.push(t('req.avgQuiz', { min, now: s.rataQuiz }));
  return bagian.join(t('req.and')) || t('req.allOther');
}

/** Nama kelulusan kalau modul Proyek Akhir kelas ini sudah selesai, misalnya "Lulus Proyek Git & GitHub". */
export function lulusProyekAkhir(ringkasan: RingkasanKelas): string | null {
  const m = ringkasan.modul.find((x) => x.mod.syaratAkhir);
  return m && m.status === 'selesai' ? m.mod.syaratAkhir!.namaLulus : null;
}

export function formatDurasi(menit: number): string {
  return menit < 90 ? t('dur.minutes', { n: menit }) : t('dur.hours', { n: Math.round(menit / 60) });
}

export function ringkasanKelas(courseId: string, progress: UserProgress): RingkasanKelas | null {
  const course = coursesData.find((c) => c.id === courseId);
  if (!course || course.status === 'soon') return null;
  const mods = modulesData.filter((m) => (m.courseId || 'java') === courseId && m.status !== 'draft').sort((a, b) => a.order - b.order);
  const selesaiSet = new Set(progress.completedLessons);
  const modul: ModulKelas[] = mods.map((mod, i) => {
    const lessons = getVisibleLessons(mod.id);
    const terbuka = checkModuleUnlocked(mod, progress);
    let sekarangSudah = false;
    const materi: MateriKelas[] = lessons.map((l, j) => {
      const done = selesaiSet.has(l.id);
      const bisa = terbuka && (!!progress.unlockAll || j === 0 || done || selesaiSet.has(lessons[j - 1].id));
      let status: StatusMateri = done ? 'selesai' : 'belum';
      if (!done && bisa && !sekarangSudah) { status = 'sekarang'; sekarangSudah = true; }
      return { lesson: l, nomor: `${i + 1}.${j + 1}`, status, bisaDibuka: bisa };
    });
    const jumlahSelesai = materi.filter((m) => m.status === 'selesai').length;
    const semua = lessons.length > 0 && jumlahSelesai === lessons.length;
    const soal = getQuizQuestions(mod.id);
    const skor = progress.quizScores?.[mod.id];
    let quiz: StatusQuiz = 'tidak-ada';
    if (soal && soal.length) {
      if (skor?.passed) quiz = 'lulus';
      else if (!(progress.unlockAll || semua) || !terbuka) quiz = 'terkunci';
      else if (skor) quiz = 'gagal';
      else quiz = 'siap';
    }
    let status: StatusModul;
    if (!terbuka) status = 'terkunci';
    else if (semua && (quiz === 'tidak-ada' || quiz === 'lulus')) status = 'selesai';
    else status = 'terbuka';
    const syaratId = mod.requires || mods[i - 1]?.id;
    return {
      mod, nomor: i + 1, status, materi, jumlahMateri: lessons.length, jumlahSelesai,
      menit: lessons.reduce((t, l) => t + (l.estimatedMinutes || 5), 0), quiz, skorQuiz: skor?.score,
      syaratJudul: status !== 'terkunci' ? undefined : mod.syaratAkhir ? teksSyaratAkhir(mod, progress) : mods.find((m) => m.id === syaratId)?.title,
    };
  });
  // Modul "sedang" = modul terbuka yang belum selesai dan SUDAH dimulai (ada materi selesai atau quiz pernah gagal).
  // Kalau belum ada yang dimulai, pakai modul terbuka pertama. Dengan begitu modul baru yang disisipkan
  // di tengah (misalnya Git Tag) tidak merebut tombol "Lanjutkan belajar" dari modul yang sedang dikerjakan.
  const belumSelesai = modul.filter((m) => m.status === 'terbuka');
  const dipilih = belumSelesai.find((m) => m.jumlahSelesai > 0 || m.quiz === 'gagal') ?? belumSelesai[0];
  if (dipilih) dipilih.status = 'sedang';

  const totalMateri = modul.reduce((t, m) => t + m.jumlahMateri, 0);
  if (totalMateri === 0) return null;
  const totalSelesai = modul.reduce((t, m) => t + m.jumlahSelesai, 0);
  let lanjut: LanjutKelas | null = null;
  const sedang = modul.find((m) => m.status === 'sedang');
  if (sedang) {
    const s = sedang.materi.find((m) => m.status === 'sekarang');
    if (s) lanjut = { keterangan: `${s.nomor} · ${s.lesson.title}`, url: `/lesson/${s.lesson.id}` };
    else if (sedang.quiz === 'siap' || sedang.quiz === 'gagal') lanjut = { keterangan: t('next.quiz', { title: sedang.mod.title }), url: `/quiz/${sedang.mod.id}` };
  }
  return { course, modul, totalMateri, totalSelesai, persen: Math.round((totalSelesai / totalMateri) * 100), totalMenit: modul.reduce((t, m) => t + m.menit, 0), lanjut };
}

/** Jalur karier yang memakai kelas ini (untuk kartu "Dipakai di jalur"). */
export function jalurKelas(courseId: string): { judul: string; keterangan: string }[] {
  return pemakaianKelas(courseId);
}

/** Judul grup modul di halaman kelas English, dilihat dari awalan id modul. */
export function judulGrupEnglish(id: string): string | null {
  const m = /^en-([a-z])\d+$/.exec(id);
  if (!m) return null;
  return ({ d: 'English Dasar', u: 'English untuk Dunia IT', m: 'English Menengah (B1)', l: 'English Lanjut (B2)', h: 'English Mahir (C1)' } as Record<string, string>)[m[1]] ?? null;
}
