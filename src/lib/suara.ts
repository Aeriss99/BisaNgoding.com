// Suara untuk kelas bahasa Inggris (kalimat Inggris dan, mulai 17 Des, kalimat Indonesia dengan suara laki-laki).
//
// Urutan yang dicoba:
//   1. Rekaman MP3 yang sudah dibuat sebelumnya (public/audio/en/*.mp3 dan public/audio/id/*.mp3).
//      Terdengar sama di semua perangkat, tidak bergantung pada suara bawaan browser.
//   2. Suara bawaan browser (speechSynthesis), hanya kalau rekamannya tidak ada.
//   3. Kalau dua-duanya tidak bisa, hasilnya 'gagal' supaya tampilan menawarkan teksnya.
//
// Daftar rekaman ada di src/data/rekaman-en.json dan rekaman-id.json: { kunci: nama_file }.
// Kunci dibuat dengan kunciSuara(). Skrip pembuat rekaman (scripts/buat-rekaman.py) memakai aturan yang sama persis.
import type { Lesson } from '../types/schema';
import daftarRekamanEn from '../data/rekaman-en.json';
import daftarRekamanId from '../data/rekaman-id.json';

/** en = kalimat bahasa Inggris, id = kalimat bahasa Indonesia (suara laki-laki). */
export type Bahasa = 'en' | 'id';

const REKAMAN: Record<Bahasa, Record<string, string>> = {
  en: daftarRekamanEn,
  id: daftarRekamanId as Record<string, string>,
};

/**
 * rekaman   = rekaman MP3 diputar
 * browser   = suara bawaan browser diputar
 * diblokir  = browser menolak memutar sebelum pengguna mengetuk layar (aturan autoplay)
 * gagal     = tidak ada cara untuk memutar suara di perangkat ini
 */
export type HasilSuara = 'rekaman' | 'browser' | 'diblokir' | 'gagal';

/** Huruf kecil, tanda baca dibuang kecuali ' dan -, spasi dirapikan. */
export function kunciSuara(teks: string): string {
  return teks
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[^a-z0-9' -]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function adaRekaman(teks: string, bahasa: Bahasa = 'en'): boolean {
  return Object.prototype.hasOwnProperty.call(REKAMAN[bahasa], kunciSuara(teks));
}

/** Naikkan kalau file rekaman diganti (nama file tetap), supaya cache lama di HP tidak dipakai lagi. */
const VERSI_REKAMAN: Record<Bahasa, number> = { en: 2, id: 1 };

/** Alamat file rekaman, atau null kalau tidak ada. Mengikuti base Vite (GitHub Pages). */
export function alamatRekaman(teks: string, bahasa: Bahasa = 'en'): string | null {
  const nama = REKAMAN[bahasa][kunciSuara(teks)];
  if (!nama) return null;
  const base = import.meta.env.BASE_URL || '/';
  return `${base}audio/${bahasa}/${nama}.mp3?v=${VERSI_REKAMAN[bahasa]}`;
}

let audioAktif: HTMLAudioElement | null = null;
let giliran = 0;

// url rekaman -> object URL (blob) yang sudah diunduh utuh dan siap diputar tanpa jeda
const siapDiputar = new Map<string, string>();
const sedangDisiapkan = new Map<string, Promise<void>>();

/** Mengunduh utuh rekaman untuk teks-teks ini (sekali per file), supaya saat diklik langsung berbunyi. */
export function siapkanSuara(daftar: string[], bahasa: Bahasa = 'en'): Promise<void> {
  if (typeof window === 'undefined' || typeof fetch !== 'function' || typeof URL.createObjectURL !== 'function') {
    return Promise.resolve();
  }
  const tugas: Promise<void>[] = [];
  for (const teks of daftar) {
    const url = alamatRekaman(teks, bahasa);
    if (!url || siapDiputar.has(url) || sedangDisiapkan.has(url)) continue;
    const p = fetch(url)
      .then((r) => (r.ok ? r.blob() : null))
      .then((b) => {
        if (b) siapDiputar.set(url, URL.createObjectURL(b));
      })
      .catch(() => undefined)
      .finally(() => {
        sedangDisiapkan.delete(url);
      });
    sedangDisiapkan.set(url, p);
    tugas.push(p);
  }
  return Promise.all(tugas).then(() => undefined);
}

/** Teks bahasa Inggris yang bisa dibacakan di satu pelajaran latihan (kartu + kata baru). */
export function teksSuaraLatihan(lesson: Lesson): string[] {
  const hasil: string[] = [];
  for (const card of lesson.cards) {
    switch (card.type) {
      case 'listen_tiles':
        hasil.push(card.text);
        break;
      case 'translate_tiles':
        hasil.push(card.direction === 'en-id' ? card.prompt : card.answers[0].join(' '));
        break;
      case 'type_translation':
        hasil.push(card.direction === 'en-id' ? card.prompt : card.answers[0]);
        break;
      case 'match_pairs':
        card.pairs.forEach((p) => hasil.push(p.en));
        break;
    }
  }
  lesson.newWords?.forEach((nw) => hasil.push(nw.word));
  return hasil;
}

/** Teks bahasa Indonesia yang bisa dibacakan di satu pelajaran latihan (soal id-en dan kolom kanan pasangan kata). */
export function teksSuaraIndonesia(lesson: Lesson): string[] {
  const hasil: string[] = [];
  for (const card of lesson.cards) {
    switch (card.type) {
      case 'translate_tiles':
      case 'type_translation':
        if (card.direction === 'id-en') hasil.push(card.prompt);
        break;
      case 'match_pairs':
        card.pairs.forEach((p) => hasil.push(p.id));
        break;
    }
  }
  // Arti kata baru dibacakan di kartu kenalan kata.
  (lesson.newWords ?? []).forEach((w) => hasil.push(w.meaning));
  return hasil;
}

/** Menghentikan suara yang sedang diputar (rekaman maupun suara browser). */
export function hentikanSuara(): void {
  giliran++;
  if (audioAktif) {
    audioAktif.pause();
    audioAktif = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Mengucapkan teks (bawaan: bahasa Inggris). Selalu mengembalikan hasil, tidak pernah melempar error.
 * Panggilan baru menghentikan suara sebelumnya.
 */
export async function ucapkan(teks: string, lambat = false, bahasa: Bahasa = 'en'): Promise<HasilSuara> {
  if (typeof window === 'undefined' || !teks.trim()) return 'gagal';
  hentikanSuara();
  const saya = giliran;

  const url = alamatRekaman(teks, bahasa);
  if (url) {
    const hasil = await putarRekaman(url, lambat, saya);
    if (hasil !== 'gagal') return hasil;
  }
  if (saya !== giliran) return 'rekaman'; // sudah digantikan panggilan lain
  return ucapkanBrowser(teks, lambat, saya, bahasa);
}

async function putarRekaman(url: string, lambat: boolean, saya: number): Promise<HasilSuara> {
  try {
    const audio = new Audio(siapDiputar.get(url) ?? url);
    // pelan: 0.7x. Browser modern menjaga nada suara tetap normal saat diperlambat.
    audio.defaultPlaybackRate = lambat ? 0.7 : 1;
    audio.playbackRate = lambat ? 0.7 : 1;
    audioAktif = audio;
    await audio.play();
    return 'rekaman';
  } catch (e) {
    const nama = (e as { name?: string } | null)?.name;
    if (saya !== giliran || nama === 'AbortError') return 'rekaman'; // dihentikan oleh suara berikutnya
    if (nama === 'NotAllowedError') return 'diblokir';
    return 'gagal'; // file tidak ada / format tidak didukung → coba suara browser
  }
}

function suaraInggris(): SpeechSynthesisVoice | undefined {
  const semua = window.speechSynthesis.getVoices();
  return (
    semua.find((v) => v.lang === 'en-US') ??
    semua.find((v) => v.lang === 'en-GB') ??
    semua.find((v) => v.lang.toLowerCase().startsWith('en'))
  );
}

/**
 * Suara Indonesia bawaan browser, hanya yang laki-laki (permintaan Lingga 17 Des: jangan suara perempuan).
 * Nama suara laki-laki yang dikenal: Ardi (Edge), Andika (Windows). Kalau tidak ada, tidak bersuara.
 */
export function suaraIndonesiaLaki(semua: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  return semua.find((v) => /^(id|in)(-|_|$)/i.test(v.lang) && /ardi|andika|\bmale\b|laki|pria/i.test(v.name));
}

function ucapkanBrowser(teks: string, lambat: boolean, saya: number, bahasa: Bahasa = 'en'): Promise<HasilSuara> {
  if (!('speechSynthesis' in window)) return Promise.resolve('gagal');
  const suaraId = bahasa === 'id' ? suaraIndonesiaLaki(window.speechSynthesis.getVoices()) : undefined;
  if (bahasa === 'id' && !suaraId) return Promise.resolve('gagal');
  return new Promise((selesai) => {
    let sudah = false;
    const akhiri = (h: HasilSuara) => {
      if (sudah) return;
      sudah = true;
      clearTimeout(batasWaktu);
      selesai(h);
    };
    // Di beberapa browser Linux tidak ada suara sama sekali: speak() diam saja tanpa error.
    const batasWaktu = setTimeout(() => akhiri(saya === giliran ? 'gagal' : 'browser'), 3000);
    try {
      const u = new SpeechSynthesisUtterance(teks);
      u.lang = bahasa === 'id' ? 'id-ID' : 'en-US';
      // Jangan memakai suara bahasa lain: kalimat Inggris dengan suara Indonesia justru mengajarkan pelafalan yang salah.
      const v = bahasa === 'id' ? suaraId : suaraInggris();
      if (v) u.voice = v;
      u.rate = lambat ? 0.6 : 0.9;
      u.onstart = () => akhiri('browser');
      u.onend = () => akhiri('browser');
      u.onerror = (ev) => {
        if (ev.error === 'not-allowed') akhiri('diblokir');
        else if (ev.error === 'interrupted' || ev.error === 'canceled') akhiri('browser');
        else akhiri('gagal');
      };
      window.speechSynthesis.speak(u);
    } catch {
      akhiri('gagal');
    }
  });
}

/**
 * Perkiraan cepat tanpa memutar suara: true kalau teks punya rekaman
 * atau browser punya suara bahasa Inggris. Dipertahankan untuk kode lama.
 */
export async function bisaBersuara(teks?: string): Promise<boolean> {
  if (teks && adaRekaman(teks)) return true;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  if (suaraInggris()) return true;
  await new Promise<void>((r) => {
    const t = setTimeout(r, 1500);
    window.speechSynthesis.addEventListener('voiceschanged', () => { clearTimeout(t); r(); }, { once: true });
  });
  return !!suaraInggris();
}
