/**
 * Logika latihan desain Kelas UI/UX (kartu pilih_desain, cari_masalah, susun_alur, kelompokkan, cek_kontras).
 * Dipisah dari komponen supaya bisa dites tanpa tampilan.
 */
import type { DaerahGambar } from '../types/schema';

/** Ubah "#rgb" atau "#rrggbb" menjadi [r, g, b] 0-255. */
export function hexKeRgb(hex: string): [number, number, number] {
  let h = hex.trim().replace(/^#/, '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error(`Warna tidak dikenal: ${hex}`);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

/** Luminans relatif menurut WCAG 2.x. */
export function luminans(hex: string): number {
  const [r, g, b] = hexKeRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Rasio kontras dua warna (1 sampai 21), dibulatkan 2 angka di belakang koma. */
export function rasioKontras(a: string, b: string): number {
  const la = luminans(a);
  const lb = luminans(b);
  const [terang, gelap] = la > lb ? [la, lb] : [lb, la];
  return Math.round(((terang + 0.05) / (gelap + 0.05)) * 100) / 100;
}

/** Urutan acak 0..n-1 yang tidak sama dengan urutan benar (kalau n > 1). */
export function acakBukanUrut(n: number, acak: () => number = Math.random): number[] {
  const hasil = Array.from({ length: n }, (_, i) => i);
  if (n < 2) return hasil;
  for (let coba = 0; coba < 20; coba++) {
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(acak() * (i + 1));
      [hasil[i], hasil[j]] = [hasil[j], hasil[i]];
    }
    if (hasil.some((v, i) => v !== i)) return hasil;
  }
  // Acak selalu menghasilkan urutan benar (hanya terjadi dengan fungsi acak buatan): tukar dua yang pertama.
  [hasil[0], hasil[1]] = [hasil[1], hasil[0]];
  return hasil;
}

/** Posisi (indeks tampilan) yang isinya belum benar. `urutan[i]` = indeks langkah yang sekarang di posisi i. */
export function posisiSalah(urutan: number[]): number[] {
  return urutan.flatMap((v, i) => (v === i ? [] : [i]));
}

/** Pindahkan isi posisi `dari` ke posisi `ke` (dipakai tombol naik/turun dan seret-lepas). */
export function pindahkan<T>(daftar: T[], dari: number, ke: number): T[] {
  if (ke < 0 || ke >= daftar.length || dari === ke) return daftar;
  const baru = [...daftar];
  const [x] = baru.splice(dari, 1);
  baru.splice(ke, 0, x);
  return baru;
}

/** Indeks item yang ditaruh di kelompok yang salah atau belum ditaruh. */
export function itemSalah(penempatan: (number | null)[], kunci: number[]): number[] {
  return kunci.flatMap((k, i) => (penempatan[i] === k ? [] : [i]));
}

/** Apakah titik (persen) berada di dalam daerah. */
export function kenaDaerah(x: number, y: number, d: DaerahGambar): boolean {
  return x >= d.x && x <= d.x + d.w && y >= d.y && y <= d.y + d.h;
}

/** Indeks daerah pertama yang terkena titik, atau -1. */
export function daerahTerkena(x: number, y: number, daftar: DaerahGambar[]): number {
  return daftar.findIndex((d) => kenaDaerah(x, y, d));
}

/** Indeks pilihan warna yang lolos (rasio >= minimal). */
export function pilihanLolos(pilihan: { warnaTeks: string; warnaLatar: string }[], minimal = 4.5): number[] {
  return pilihan.flatMap((p, i) => (rasioKontras(p.warnaTeks, p.warnaLatar) >= minimal ? [i] : []));
}

/** Dua himpunan indeks sama persis. */
export function samaPersis(a: number[], b: number[]): boolean {
  const urut = (x: number[]) => [...x].sort((p, q) => p - q);
  const ua = urut(a);
  const ub = urut(b);
  return ua.length === ub.length && ua.every((v, i) => v === ub[i]);
}
