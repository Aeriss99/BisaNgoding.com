import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import type { SkenarioCard, PanduanLaptopCard } from '../../types/schema';
import { SkenarioCardComponent, PanduanLaptopCardComponent } from './SkenarioCard';

const kartu: SkenarioCard = {
  type: 'skenario',
  judul: 'Skenario: Tes',
  peran: 'Kamu on-call.',
  situasi: 'Alert berbunyi.',
  langkah: [
    {
      pertanyaan: 'Langkah pertama?',
      pilihan: [
        { teks: 'Diam saja', akibat: 'Makin parah.' },
        { teks: 'Rollback dulu', akibat: 'Pulih.', terbaik: true },
        { teks: 'Restart semua', akibat: 'Sebentar saja.' },
      ],
    },
    {
      pertanyaan: 'Lalu?',
      pilihan: [
        { teks: 'Tulis postmortem', akibat: 'Tercatat.', terbaik: true },
        { teks: 'Lupakan', akibat: 'Terulang.' },
        { teks: 'Salahkan orang', akibat: 'Tim takut.' },
      ],
    },
  ],
  penutup: 'Pulihkan dulu.',
};

describe('Kartu skenario', () => {
  it('pilihan kurang tepat menampilkan akibat dan boleh diulang; langkah berikutnya terbuka setelah pilihan terbaik', () => {
    const onSuccess = vi.fn();
    render(<SkenarioCardComponent card={kartu} onSuccess={onSuccess} />);
    expect(screen.queryByText('Lalu?')).toBeNull();

    fireEvent.click(screen.getByText('Diam saja'));
    expect(screen.getByText('Makin parah.')).toBeInTheDocument();
    expect(screen.queryByText('Lanjut ke kejadian berikutnya')).toBeNull();

    fireEvent.click(screen.getByText('Rollback dulu'));
    expect(screen.getByText('Pulih.')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Lanjut ke kejadian berikutnya'));
    expect(screen.getByText('Lalu?')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Tulis postmortem'));
    expect(screen.getByText('Pulihkan dulu.')).toBeInTheDocument();
    expect(onSuccess).toHaveBeenCalledWith(2);
  });

  it('semua benar di percobaan pertama memberi attempts 1', () => {
    const onSuccess = vi.fn();
    render(<SkenarioCardComponent card={kartu} onSuccess={onSuccess} />);
    fireEvent.click(screen.getByText('Rollback dulu'));
    fireEvent.click(screen.getByText('Lanjut ke kejadian berikutnya'));
    fireEvent.click(screen.getByText('Tulis postmortem'));
    expect(onSuccess).toHaveBeenCalledWith(1);
  });
});

describe('Kartu panduan laptop', () => {
  beforeEach(() => localStorage.clear());
  const panduan: PanduanLaptopCard = {
    type: 'panduan_laptop',
    judul: 'Coba di Laptop: Tes',
    pembuka: 'Ayo coba.',
    syarat: ['Docker'],
    langkah: [{ teks: 'Cek versi', kode: 'docker --version', hasil: 'Docker version 27' }, { teks: 'Jalankan' }],
    penutup: 'Selesai.',
  };

  it('centang langkah tersimpan dan dihitung', () => {
    const { unmount } = render(<PanduanLaptopCardComponent card={panduan} />);
    expect(screen.getByText('docker --version')).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Langkah 1 sudah dicoba'));
    expect(screen.getByText(/1 dari 2 langkah sudah dicoba/)).toBeInTheDocument();
    unmount();
    render(<PanduanLaptopCardComponent card={panduan} />);
    expect(screen.getByText(/1 dari 2 langkah sudah dicoba/)).toBeInTheDocument();
  });
});
