import '@testing-library/jest-dom/vitest';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { FillBlankCardComponent } from './QuizCards';
import type { FillBlankCard } from '../../types/schema';
import { labelKartu } from '../../lib/materi';

describe('Tantangan isian (kelas praktik di laptop)', () => {
  const kartu: FillBlankCard = {
    type: 'fill_blank',
    tantangan: true,
    question: 'tampilkan jumlah gelas.',
    code: '<Text>Gelas: {___}</Text>',
    answers: ['jumlah'],
    hasil: 'Gelas: 3',
    kenapa: 'Kurung kurawal menampilkan isi variabel.',
  };

  it('menampilkan tujuan dan hasil yang harus muncul, kenapa begitu baru setelah benar', () => {
    const selesai = vi.fn();
    render(<FillBlankCardComponent card={kartu} onSuccess={selesai} />);
    expect(screen.getByText('Tujuan: tampilkan jumlah gelas.')).toBeInTheDocument();
    expect(screen.getByText('Hasil yang harus muncul')).toBeInTheDocument();
    expect(screen.getByText('Gelas: 3')).toBeInTheDocument();
    expect(screen.queryByText(/Kenapa begitu/)).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Isian 1'), { target: { value: 'jumlah' } });
    fireEvent.click(screen.getByRole('button', { name: /Cek Jawaban/ }));
    expect(selesai).toHaveBeenCalledWith(1);
    expect(screen.getByText(/Kenapa begitu/)).toBeInTheDocument();
  });

  it('label kartunya TANTANGAN, isian biasa tetap ISI YANG KOSONG', () => {
    expect(labelKartu('fill_blank', 'react-native', true)).toBe('TANTANGAN');
    expect(labelKartu('fill_blank', 'react-native')).toBe('ISI YANG KOSONG');
  });
});
