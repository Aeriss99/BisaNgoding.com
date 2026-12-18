import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import {
  rasioKontras,
  acakBukanUrut,
  posisiSalah,
  pindahkan,
  itemSalah,
  daerahTerkena,
  pilihanLolos,
  samaPersis,
} from '../lib/latihanDesain';
import {
  PilihDesainCardComponent,
  CariMasalahCardComponent,
  SusunAlurCardComponent,
  KelompokkanCardComponent,
  CekKontrasCardComponent,
} from '../components/cards/LatihanDesain';
import type { PilihDesainCard, CariMasalahCard, SusunAlurCard, KelompokkanCard, CekKontrasCard } from '../types/schema';

describe('logika latihan desain', () => {
  it('rasio kontras sesuai WCAG', () => {
    expect(rasioKontras('#000000', '#ffffff')).toBe(21);
    expect(rasioKontras('#fff', '#fff')).toBe(1);
    expect(rasioKontras('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
    expect(rasioKontras('#777777', '#ffffff')).toBeLessThan(4.5);
    expect(rasioKontras('#ffffff', '#767676')).toBe(rasioKontras('#767676', '#ffffff'));
    expect(() => rasioKontras('merah', '#fff')).toThrow();
  });

  it('acakan tidak pernah sama dengan urutan benar, dan berisi semua langkah', () => {
    for (let n = 2; n < 8; n++) {
      const u = acakBukanUrut(n);
      expect([...u].sort()).toEqual(Array.from({ length: n }, (_, i) => i));
      expect(posisiSalah(u).length).toBeGreaterThan(0);
    }
    expect(acakBukanUrut(3, () => 0.999999)).not.toEqual([0, 1, 2]);
    expect(acakBukanUrut(1)).toEqual([0]);
  });

  it('pindahkan, posisiSalah, itemSalah, daerah, kontras lolos', () => {
    expect(pindahkan(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
    expect(pindahkan(['a', 'b'], 0, 5)).toEqual(['a', 'b']);
    expect(posisiSalah([0, 2, 1])).toEqual([1, 2]);
    expect(itemSalah([0, 1, null], [0, 0, 1])).toEqual([1, 2]);
    expect(daerahTerkena(15, 15, [{ x: 50, y: 50, w: 10, h: 10 }, { x: 10, y: 10, w: 10, h: 10 }])).toBe(1);
    expect(daerahTerkena(0, 0, [{ x: 50, y: 50, w: 10, h: 10 }])).toBe(-1);
    expect(pilihanLolos([{ warnaTeks: '#000', warnaLatar: '#fff' }, { warnaTeks: '#aaa', warnaLatar: '#fff' }])).toEqual([0]);
    expect(samaPersis([10, 2], [2, 10])).toBe(true);
    expect(samaPersis([1], [1, 2])).toBe(false);
  });
});

describe('kartu pilih_desain', () => {
  const kartu: PilihDesainCard = {
    type: 'pilih_desain',
    pertanyaan: 'Mana yang lebih jelas?',
    pilihan: [
      { label: 'A', gambar: 'a.svg', alt: 'A', penjelasan: 'Tombolnya kecil.' },
      { label: 'B', gambar: 'b.svg', alt: 'B', benar: true, penjelasan: 'Tombolnya besar.' },
    ],
  };
  it('pilihan salah menampilkan penjelasan dan boleh dicoba lagi; benar memanggil onSuccess(2)', () => {
    const ok = vi.fn();
    render(<PilihDesainCardComponent card={kartu} onSuccess={ok} />);
    fireEvent.click(screen.getByRole('button', { name: 'Desain A' }));
    expect(screen.getByText('Tombolnya kecil.')).toBeInTheDocument();
    expect(ok).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Desain B' }));
    expect(screen.getByText('Tombolnya besar.')).toBeInTheDocument();
    expect(ok).toHaveBeenCalledWith(2);
  });
});

describe('kartu cari_masalah', () => {
  const kartu: CariMasalahCard = {
    type: 'cari_masalah',
    pertanyaan: 'Cari 2 masalah',
    gambar: 'x.svg',
    alt: 'Layar',
    petunjuk: 'Lihat tombolnya.',
    masalah: [
      { x: 0, y: 0, w: 50, h: 50, judul: 'Teks kecil', penjelasan: 'Terlalu kecil.' },
      { x: 50, y: 50, w: 50, h: 50, judul: 'Tombol samar', penjelasan: 'Kurang kontras.' },
    ],
  };
  it('ketukan di luar daerah memberi petunjuk; semua masalah ditemukan memanggil onSuccess', () => {
    const ok = vi.fn();
    const { container } = render(<CariMasalahCardComponent card={kartu} onSuccess={ok} />);
    const kotak = container.querySelector('.cursor-crosshair') as HTMLDivElement;
    kotak.getBoundingClientRect = () => ({ left: 0, top: 0, width: 100, height: 100, right: 100, bottom: 100, x: 0, y: 0, toJSON: () => ({}) });
    fireEvent.click(kotak, { clientX: 75, clientY: 10 });
    expect(screen.getByText('Lihat tombolnya.')).toBeInTheDocument();
    fireEvent.click(kotak, { clientX: 10, clientY: 10 });
    expect(screen.getByText('Ketemu: Teks kecil')).toBeInTheDocument();
    expect(ok).not.toHaveBeenCalled();
    fireEvent.click(kotak, { clientX: 90, clientY: 90 });
    expect(screen.getAllByTestId('daerah-ketemu')).toHaveLength(2);
    expect(ok).toHaveBeenCalledWith(2);
  });
});

describe('kartu susun_alur', () => {
  const kartu: SusunAlurCard = { type: 'susun_alur', pertanyaan: 'Urutkan', langkah: ['Buka aplikasi', 'Pilih menu', 'Bayar'], penjelasan: 'Mantap.' };
  it('urutan bisa diubah dengan tombol; benar memanggil onSuccess', () => {
    const ok = vi.fn();
    render(<SusunAlurCardComponent card={kartu} onSuccess={ok} />);
    const teks = () => screen.getAllByTestId('langkah-alur').map((li) => li.textContent ?? '');
    // Urutkan dengan tombol naik: untuk setiap langkah dari atas, naikkan sampai di posisinya.
    kartu.langkah.forEach((l, target) => {
      for (let n = 0; n < 5; n++) {
        const pos = teks().findIndex((t) => t.includes(l));
        if (pos <= target) break;
        fireEvent.click(screen.getByRole('button', { name: `Naikkan: ${l}` }));
      }
    });
    fireEvent.click(screen.getByText('Periksa urutan'));
    expect(screen.getByText('Urutannya sudah benar')).toBeInTheDocument();
    expect(ok).toHaveBeenCalledWith(1);
  });
});

describe('kartu kelompokkan', () => {
  const kartu: KelompokkanCard = {
    type: 'kelompokkan',
    pertanyaan: 'Kelompokkan',
    kelompok: ['Harga', 'Pengiriman'],
    item: [
      { teks: 'Ongkir mahal', kelompok: 1 },
      { teks: 'Diskon sedikit', kelompok: 0 },
    ],
    penjelasan: 'Rapi.',
  };
  it('ketuk catatan lalu ketuk kotak; salah ditandai, lalu bisa diperbaiki', () => {
    const ok = vi.fn();
    render(<KelompokkanCardComponent card={kartu} onSuccess={ok} />);
    const kotak = (n: string) => screen.getByRole('region', { name: `Kelompok ${n}` });
    fireEvent.click(screen.getByText('Ongkir mahal'));
    fireEvent.click(within(kotak('Harga')).getByRole('button', { name: /Harga/ }));
    fireEvent.click(screen.getByText('Diskon sedikit'));
    fireEvent.click(within(kotak('Harga')).getByRole('button', { name: /Harga/ }));
    fireEvent.click(screen.getByText('Periksa kelompok'));
    expect(screen.getByText(/1 catatan belum di kelompok yang tepat/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Keluarkan: Ongkir mahal' }));
    fireEvent.click(screen.getByText('Ongkir mahal'));
    fireEvent.click(within(kotak('Pengiriman')).getByRole('button', { name: /Pengiriman/ }));
    fireEvent.click(screen.getByText('Periksa kelompok'));
    expect(screen.getByText('Rapi.')).toBeInTheDocument();
    expect(ok).toHaveBeenCalledWith(2);
  });
});

describe('kartu cek_kontras', () => {
  const kartu: CekKontrasCard = {
    type: 'cek_kontras',
    pertanyaan: 'Mana yang terbaca?',
    pilihan: [
      { teks: 'Hitam di putih', warnaTeks: '#111111', warnaLatar: '#ffffff' },
      { teks: 'Abu muda di putih', warnaTeks: '#bbbbbb', warnaLatar: '#ffffff' },
    ],
    penjelasan: 'Kontras cukup.',
  };
  it('pilihan kurang menampilkan rasio; pilihan tepat memanggil onSuccess', () => {
    const ok = vi.fn();
    render(<CekKontrasCardComponent card={kartu} onSuccess={ok} />);
    fireEvent.click(screen.getByText('Abu muda di putih'));
    fireEvent.click(screen.getByText('Periksa pilihan'));
    expect(screen.getByText(/Belum tepat/)).toBeInTheDocument();
    expect(screen.getAllByText(/rasio .*:1/).length).toBe(2);
    fireEvent.click(screen.getByText('Abu muda di putih'));
    fireEvent.click(screen.getByText('Hitam di putih'));
    fireEvent.click(screen.getByText('Periksa pilihan'));
    expect(screen.getByText('Kontras cukup.')).toBeInTheDocument();
    expect(ok).toHaveBeenCalledWith(2);
  });
});
