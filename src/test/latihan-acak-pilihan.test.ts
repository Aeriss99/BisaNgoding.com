import { describe, it, expect } from 'vitest';
import { acakUrutan } from '../lib/latihan';

/** Kelas English: jawaban benar pilihan ganda di data selalu pilihan pertama, jadi urutannya diacak saat tampil. */
describe('acakUrutan', () => {
  it('menghasilkan semua nomor pilihan tepat sekali', () => {
    for (let n = 0; n <= 5; n++) {
      expect([...acakUrutan(n)].sort()).toEqual(Array.from({ length: n }, (_, i) => i));
    }
  });

  it('jawaban benar tidak selalu tampil di posisi pertama', () => {
    const posisi = new Set<number>();
    for (let i = 0; i < 200; i++) posisi.add(acakUrutan(4).indexOf(0));
    expect(posisi.size).toBe(4);
  });

  it('bisa diatur dengan pengacak tetap (untuk tes)', () => {
    expect(acakUrutan(4, () => 0)).toEqual([1, 2, 3, 0]);
  });
});
