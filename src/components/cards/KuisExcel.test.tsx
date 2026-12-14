import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { FillBlankCardComponent, PredictOutputCardComponent, UnderstandingCheckCardComponent } from './QuizCards';
import type { FillBlankCard, PredictOutputCard, UnderstandingCheckCard } from '../../types/schema';

describe('Isi yang Kosong', () => {
  const kartu: FillBlankCard = { type: 'fill_blank', question: 'Bulatkan B2.', code: '=ROUND(B2;___)', answers: ['0'] };

  it('kotak kosong hanya diberi peringatan, tidak dihitung salah', () => {
    render(<FillBlankCardComponent card={kartu} onSuccess={vi.fn()} />);
    const cek = screen.getByRole('button', { name: /Cek Jawaban/ });
    fireEvent.click(cek);
    fireEvent.click(cek);
    fireEvent.click(cek);
    expect(screen.getByText(/Isi dulu kotak yang kosong/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Tunjukkan jawaban/ })).not.toBeInTheDocument();
  });

  it('tombol Tunjukkan jawaban baru muncul setelah 2 kali salah mengisi', () => {
    render(<FillBlankCardComponent card={kartu} onSuccess={vi.fn()} />);
    const isian = screen.getByLabelText('Isian 1');
    const cek = screen.getByRole('button', { name: /Cek Jawaban/ });
    fireEvent.change(isian, { target: { value: '2' } });
    fireEvent.click(cek);
    expect(screen.queryByRole('button', { name: /Tunjukkan jawaban/ })).not.toBeInTheDocument();
    fireEvent.click(cek);
    expect(screen.getByRole('button', { name: /Tunjukkan jawaban/ })).toBeInTheDocument();
  });
});

describe('Soal Excel tampil sebagai lembar kerja', () => {
  const tebak: PredictOutputCard = {
    type: 'predict_output',
    question: 'Apa yang tampil di B1?',
    code: 'A1: 12001\nB1: =ROUNDUP(A1;-3)',
    options: ['13000', '12000', '12001', '12100'],
    answer: 0,
    explanation: 'ROUNDUP(12001;-3) membulatkan ke ribuan terdekat ke atas, hasilnya 13000.',
  };

  it('kepala kolom A, B dan nomor baris 1, bukan nomor baris editor', () => {
    render(<PredictOutputCardComponent card={tebak} onSuccess={vi.fn()} language="excel" />);
    const lembar = screen.getByTestId('lembar-soal');
    expect(lembar).toHaveTextContent('A');
    expect(lembar).toHaveTextContent('=ROUNDUP(A1;-3)');
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['', 'A', 'B', '1']);
  });

  it('kelas lain tetap memakai editor kode', () => {
    render(<PredictOutputCardComponent card={tebak} onSuccess={vi.fn()} language="java" />);
    expect(screen.queryByTestId('lembar-soal')).not.toBeInTheDocument();
  });

  it('jawaban benar: pilihan hijau dan kotak berisi status serta penjelasan', () => {
    const cek: UnderstandingCheckCard = { type: 'understanding_check', minCorrect: 2, questions: [{ ...tebak, remedial: 'x' }] };
    render(<UnderstandingCheckCardComponent card={cek} onSuccess={vi.fn()} onNavigateToTheory={vi.fn()} language="excel" />);
    fireEvent.click(screen.getByRole('button', { name: /^13000/ }));
    expect(screen.getByText('Benar!')).toBeInTheDocument();
    expect(screen.getByText(/membulatkan ke ribuan terdekat ke atas, hasilnya 13000/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^13000/ }).className).toContain('!bg-[var(--color-success-light)]');
    expect(screen.getByTestId('tanda-benar')).toBeInTheDocument();
  });

  it('jawaban salah: kotak berisi status, jawaban benar, dan penjelasan soal', () => {
    const cek: UnderstandingCheckCard = { type: 'understanding_check', minCorrect: 2, questions: [{ ...tebak, remedial: 'Penjelasan konsep.' }] };
    render(<UnderstandingCheckCardComponent card={cek} onSuccess={vi.fn()} onNavigateToTheory={vi.fn()} language="excel" />);
    fireEvent.click(screen.getByRole('button', { name: /^12000/ }));
    expect(screen.getByText('Kurang tepat.')).toBeInTheDocument();
    expect(screen.getByTestId('penjelasan-salah')).toHaveTextContent('Jawaban yang benar: 13000. ROUNDUP(12001;-3) membulatkan');
    expect(screen.getByText('Penjelasan konsep.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^12000/ }).className).toContain('!bg-[var(--color-danger-light)]');
  });
});
