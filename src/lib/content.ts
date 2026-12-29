import type { Lesson, Module, QuizQuestion, Course } from '../types/schema';
import { acakPilihanPelajaran } from './quizLogic';
import coursesJson from '../../content/courses.json';
import coursesEn from '../../content-en/courses.json';
import { currentLanguage } from '../i18n';
import javaModules from '../../content/java/modules.json';
import jsModules from '../../content/javascript/modules.json';
import englishModules from '../../content/english/modules.json';
import gitModules from '../../content/git/modules.json';
import mysqlModules from '../../content/mysql/modules.json';
import linuxModules from '../../content/linux/modules.json';
import htmlCssModules from '../../content/html-css/modules.json';
import restApiModules from '../../content/rest-api/modules.json';
import springBootModules from '../../content/spring-boot/modules.json';
import devopsModules from '../../content/devops/modules.json';
import tailwindModules from '../../content/tailwind/modules.json';
import reactModules from '../../content/react/modules.json';
import excelModules from '../../content/excel/modules.json';
import pythonModules from '../../content/python/modules.json';
import typescriptModules from '../../content/typescript/modules.json';
import nodejsModules from '../../content/nodejs/modules.json';
import phpModules from '../../content/php/modules.json';
import kerjaSeModules from '../../content/kerja-se/modules.json';
import microservicesModules from '../../content/microservices/modules.json';
import uiuxModules from '../../content/uiux/modules.json';
import aiModules from '../../content/ai/modules.json';
import reactNativeModules from '../../content/react-native/modules.json';
import laravelModules from '../../content/laravel/modules.json';
import strukturProyekModules from '../../content/struktur-proyek/modules.json';

const allModules = [...javaModules, ...jsModules, ...englishModules, ...gitModules, ...mysqlModules, ...linuxModules, ...htmlCssModules, ...restApiModules, ...springBootModules, ...devopsModules, ...tailwindModules, ...reactModules, ...excelModules, ...pythonModules, ...typescriptModules, ...nodejsModules, ...phpModules, ...kerjaSeModules, ...microservicesModules, ...uiuxModules, ...aiModules, ...reactNativeModules, ...laravelModules, ...strukturProyekModules] as Module[];

/** Classes hidden when the app is in English (English for IT teaches English to Indonesian speakers). */
export const HIDDEN_IN_ENGLISH = new Set(['english-it']);

/** Classes whose lessons are already available in English (content-en/<id>/modules.json). */
const englishModuleFiles = import.meta.glob('../../content-en/*/modules.json', { eager: true });
export const ENGLISH_COURSES = new Set(
  Object.keys(englishModuleFiles).map((p) => p.split('/').slice(-2, -1)[0]),
);

/** True when the class is shown in Indonesian while the app is in English. */
export function isIndonesianOnly(courseId: string): boolean {
  return currentLanguage() === 'en' && !ENGLISH_COURSES.has(courseId);
}

function buildCourses(): Course[] {
  const base = coursesJson as Course[];
  if (currentLanguage() !== 'en') return base;
  const overlay = coursesEn as Record<string, Partial<Course>>;
  return base
    .filter((c) => !HIDDEN_IN_ENGLISH.has(c.id))
    .map((c) => ({ ...c, ...(overlay[c.id] ?? {}) }));
}

export const coursesData = buildCourses();
export const modulesData =
  currentLanguage() === 'en' ? allModules.filter((m) => !HIDDEN_IN_ENGLISH.has(m.courseId ?? '')) : allModules;

/**
 * Alias resmi: moduleId yang dipakai di file pelajaran -> id modul di modules.json.
 * JANGAN pakai pencocokan longgar (endsWith/includes). Dulu 'js-dasar' ikut cocok
 * dengan modul Java 'dasar' sehingga pelajaran JavaScript bocor ke modul Java Dasar.
 * Tambah baris baru di sini kalau ada modul yang id-nya beda dengan moduleId pelajarannya.
 */
const MODULE_ALIAS: Record<string, string> = {
  'java-dasar': 'dasar',
};

/** Samakan id apa pun ke id resmi modules.json. Pencocokan selalu persis. */
function canonicalModuleId(id: string): string {
  if (!id) return '';
  return MODULE_ALIAS[id] ?? id;
}

/** Kembalikan id modul resmi dari modules.json (dipakai untuk semua URL) */
export function resolveModuleId(idOrAlias: string): string {
  const found = modulesData.find((m) => m.id === idOrAlias);
  return found ? found.id : idOrAlias;
}

export function getModule(idOrAlias: string): Module | undefined {
  return modulesData.find((m) => m.id === idOrAlias);
}

const lessonFiles = import.meta.glob('../../content/**/*.json', {
  eager: true,
});
const lessonsCache: Record<string, Lesson> = {};
/**
 * Folder materi (path lengkap, misalnya "../../content/git/modul-01-dasar") -> moduleId.
 * Kuncinya path LENGKAP, bukan nama folder saja: nama folder boleh sama di kelas berbeda
 * (contoh: git/modul-01-dasar dan rest-api/modul-01-dasar). Dulu kuncinya nama folder saja,
 * akibatnya quiz Git Dasar tidak muncul dan REST API modul 1 menampilkan quiz Git.
 */
const folderToModuleId: Record<string, string> = {};

/** Path folder dari path file, misalnya "../../content/git/modul-01-dasar/quiz.json" -> "../../content/git/modul-01-dasar". */
export function folderDari(path: string): string {
  const i = path.lastIndexOf('/');
  return i < 0 ? '' : path.slice(0, i);
}

Object.keys(lessonFiles).forEach((path) => {
  if (
    path.endsWith('modules.json') ||
    path.endsWith('courses.json') ||
    path.endsWith('quiz.json') ||
    path.endsWith('outline.json') ||
    path.endsWith('achievements.json') ||
    path.endsWith('roadmap.json') ||
    path.endsWith('jalur-karier.json')
  )
    return;
  const mod = lessonFiles[path] as any;
  const data = mod?.default || mod;
  if (!data || !data.id) {
    console.error(
      `Gagal memuat ${path}: data kosong atau tidak ada field 'id'`
    );
    return;
  }
  if (lessonsCache[data.id]) {
    console.error(`ID pelajaran dobel: '${data.id}' di ${path}`);
  }
  // Urutan pilihan jawaban diacak sekali setiap halaman dimuat, supaya kunci tidak selalu di posisi yang sama.
  lessonsCache[data.id] = acakPilihanPelajaran(data as Lesson);

  const folder = folderDari(path);
  if (folder && data.moduleId) {
    folderToModuleId[folder] = data.moduleId;
  }
});

// Peringatan dini kalau ada pelajaran yang moduleId-nya tidak terdaftar di modules.json
{
  const idResmi = new Set(allModules.map((m) => m.id));
  const yatim = new Set<string>();
  Object.values(lessonsCache).forEach((l) => {
    if (!idResmi.has(canonicalModuleId(l.moduleId))) yatim.add(l.moduleId);
  });
  if (yatim.size > 0) {
    console.error(
      `moduleId tidak dikenal (pelajaran tidak akan muncul): ${[...yatim].join(', ')}. ` +
        `Daftarkan di modules.json atau tambahkan ke MODULE_ALIAS di src/lib/content.ts`
    );
  }
}

/** Syarat modul Proyek Akhir: semua modul lain di kelasnya selesai (materi + quiz lulus) dan rata-rata quiz cukup. */
export function syaratAkhir(mod: Module, progress: any): { terpenuhi: boolean; modulBelum: number; rataQuiz: number } {
  const lain = modulesData.filter((m) => (m.courseId || 'java') === (mod.courseId || 'java') && m.status !== 'draft' && m.id !== mod.id);
  let modulBelum = 0;
  const skor: number[] = [];
  for (const m of lain) {
    const lessons = getVisibleLessons(m.id);
    const materiSelesai = lessons.length > 0 && lessons.every((l) => (progress.completedLessons ?? []).includes(l.id));
    const quiz = getQuizQuestions(m.id);
    const nilai = progress.quizScores?.[m.id];
    if (quiz && quiz.length) skor.push(nilai?.score ?? 0);
    if (!materiSelesai || (quiz && quiz.length && !nilai?.passed)) modulBelum++;
  }
  const rataQuiz = skor.length ? Math.round(skor.reduce((a, b) => a + b, 0) / skor.length) : 0;
  const minimal = mod.syaratAkhir?.rataQuizMinimal ?? 0;
  return { terpenuhi: modulBelum === 0 && rataQuiz >= minimal, modulBelum, rataQuiz };
}

export function checkModuleUnlocked(mod: Module, progress: any): boolean {
  if (progress.unlockAll) return true;
  // Modul yang sudah terbuka saat modul lain di kelas ini di-reset tetap terbuka.
  if (progress.modulTetapTerbuka?.includes(mod.id)) return true;
  if (mod.syaratAkhir) return syaratAkhir(mod, progress).terpenuhi;
  const courseModules = modulesData
    .filter((m) => (m.courseId || 'java') === (mod.courseId || 'java') && m.status !== 'draft')
    .sort((a, b) => a.order - b.order);
  
  const index = courseModules.findIndex(m => m.id === mod.id);
  if (index <= 0) return true;

  const reqId = mod.requires || courseModules[index - 1].id;
  const reqMod = courseModules.find(m => m.id === reqId);
  if (!reqMod) return true;

  const reqLessons = getVisibleLessons(reqMod.id);
  const reqAllLessonsCompleted = reqLessons.length > 0 && reqLessons.every((l) => progress.completedLessons.includes(l.id));
  const reqScore = progress.quizScores?.[reqMod.id];
  const reqQuiz = getQuizQuestions(reqMod.id);
  
  return reqAllLessonsCompleted && (!reqQuiz || reqQuiz.length === 0 || reqScore?.passed);
}

/** Nomor urut modul di dalam kelasnya (1, 2, 3, ...), hanya menghitung modul yang tidak draft. */
export function nomorModul(moduleId: string): { nomor: number; total: number } | null {
  const mod = getModule(moduleId);
  if (!mod) return null;
  const courseId = mod.courseId || 'java';
  const daftar = modulesData
    .filter((m) => (m.courseId || 'java') === courseId && m.status !== 'draft')
    .sort((a, b) => a.order - b.order);
  const i = daftar.findIndex((m) => m.id === mod.id);
  return i < 0 ? null : { nomor: i + 1, total: daftar.length };
}

export function isSkeletonLesson(lesson: Lesson): boolean {
  const t = lesson.title || '';
  return (
    t.includes(' - Pelajaran ') ||
    t.includes('TODO') ||
    (lesson.cards?.length ?? 0) <= 1
  );
}

export function getLesson(id: string): Lesson | undefined {
  return lessonsCache[id];
}

/**
 * Indeks pelajaran per modul, dibuat sekali. Dulu setiap panggilan menyaring dan mengurutkan
 * semua 2.000+ pelajaran, padahal halaman kelas, menu notifikasi, dan progres memanggilnya untuk
 * setiap modul di setiap render: itu yang membuat pindah halaman terasa berat di HP.
 */
let indeksSemua: Map<string, Lesson[]> | null = null;
let indeksTampil: Map<string, Lesson[]> | null = null;

function bangunIndeks() {
  const semua = new Map<string, Lesson[]>();
  for (const l of Object.values(lessonsCache)) {
    const id = canonicalModuleId(l.moduleId);
    if (!id) continue;
    const daftar = semua.get(id);
    if (daftar) daftar.push(l);
    else semua.set(id, [l]);
  }
  const tampil = new Map<string, Lesson[]>();
  for (const [id, daftar] of semua) {
    daftar.sort((a, b) => a.order - b.order);
    tampil.set(id, daftar.filter((l) => !isSkeletonLesson(l)));
  }
  indeksSemua = semua;
  indeksTampil = tampil;
}

/** Semua pelajaran modul, termasuk skeleton */
export function getLessonsForModule(idOrAlias: string): Lesson[] {
  if (!indeksSemua) bangunIndeks();
  return (indeksSemua!.get(canonicalModuleId(idOrAlias)) ?? []).slice();
}

/** Pelajaran yang layak ditampilkan ke user */
export function getVisibleLessons(idOrAlias: string): Lesson[] {
  if (!indeksTampil) bangunIndeks();
  return (indeksTampil!.get(canonicalModuleId(idOrAlias)) ?? []).slice();
}

const quizFiles = import.meta.glob('../../content/**/quiz.json', {
  eager: true,
});

/** Bank soal per modul, dibuat sekali (dulu setiap panggilan memeriksa semua file quiz). */
let indeksQuiz: Map<string, QuizQuestion[]> | null = null;

/** Ambil bank soal quiz sebuah modul, null jika belum ada */
export function getQuizQuestions(idOrAlias: string): QuizQuestion[] | null {
  const target = canonicalModuleId(idOrAlias);
  if (!target) return null;
  if (!indeksQuiz) {
    indeksQuiz = new Map();
    for (const path of Object.keys(quizFiles)) {
      const folderModuleId = folderToModuleId[folderDari(path)];
      if (!folderModuleId) continue;
      const id = canonicalModuleId(folderModuleId);
      if (indeksQuiz.has(id)) continue;
      const raw = quizFiles[path] as any;
      const data = raw?.default || raw;
      if (Array.isArray(data) && data.length > 0) indeksQuiz.set(id, data as QuizQuestion[]);
    }
  }
  return indeksQuiz.get(target) ?? null;
}
