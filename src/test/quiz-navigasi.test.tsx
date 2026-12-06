import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { KonfirmasiProvider } from '../components/ui/DialogKonfirmasi';
import * as AuthContextModule from '../context/AuthContext';
import * as ProgressContextModule from '../context/ProgressContext';
import type { QuizQuestion } from '../types/schema';

// Tiga soal tetap (tanpa acak) supaya urutan dan kunci jawabannya pasti.
const SOAL: QuizQuestion[] = [
  { id: 'u-1', question: 'Soal pertama?', options: ['Satu', 'Dua', 'Tiga', 'Empat'], answer: 1, explanation: 'Karena dua.' },
  { id: 'u-2', question: 'Soal kedua?', options: ['Merah', 'Hijau', 'Biru', 'Kuning'], answer: 0, explanation: 'Karena merah.' },
  { id: 'u-3', question: 'Soal ketiga?', options: ['Kopi', 'Teh', 'Susu', 'Air'], answer: 3, explanation: 'Karena air.' },
];

vi.mock('../lib/quizLogic', async (asli) => ({
  ...(await asli<typeof import('../lib/quizLogic')>()),
  prepareQuiz: () => SOAL,
}));

import QuizPage from '../pages/Quiz';

const saveQuizScore = vi.fn();
const catatJawabanSalah = vi.fn();

function tampilkan() {
  vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({ user: null, isAdmin: false, masukGoogle: vi.fn(), keluar: vi.fn(), isSupabaseConfigured: false } as any);
  vi.spyOn(ProgressContextModule, 'useProgress').mockReturnValue({
    progress: { completedLessons: [], passedChecks: [], moduleStatus: {}, quizScores: {}, xp: 0, streak: 0, lastActiveDate: '2026-12-06', unlockAll: true },
    saveQuizScore,
    catatJawabanSalah,
    addXP: vi.fn(),
    touchActivity: vi.fn(),
    streakHariIni: 0,
  } as any);
  render(
    <KonfirmasiProvider>
      <MemoryRouter initialEntries={['/quiz/spring-restful-api']}>
        <Routes>
          <Route path="/quiz/:moduleId" element={<QuizPage />} />
        </Routes>
      </MemoryRouter>
    </KonfirmasiProvider>
  );
}

describe('Quiz modul: pilihan A-D, lewati, kembali, jawaban benar langsung tampil', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    saveQuizScore.mockClear();
    catatJawabanSalah.mockClear();
  });

  it('pilihan diberi huruf A, B, C, D', async () => {
    tampilkan();
    await screen.findByText('Soal pertama?');
    const pilihan = screen.getAllByRole('button', { pressed: false }).filter((b) => /^[A-D]/.test(b.textContent || ''));
    expect(pilihan.map((b) => b.textContent)).toEqual(['ASatu', 'BDua', 'CTiga', 'DEmpat']);
  });

  it('salah jawab: jawaban benar dan penjelasan langsung muncul, pilihan terkunci', async () => {
    tampilkan();
    await screen.findByText('Soal pertama?');
    fireEvent.click(screen.getByText('Tiga'));
    expect(screen.getByRole('status').textContent).toContain('Kurang tepat. Jawaban yang benar: B. Dua');
    expect(screen.getByText('Karena dua.')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Dua'));
    expect(screen.getByRole('status').textContent).toContain('Kurang tepat');
    expect(screen.getByLabelText('Soal 1, salah')).toBeInTheDocument();
  });

  it('benar: muncul Benar! dan nomor soal hijau', async () => {
    tampilkan();
    await screen.findByText('Soal pertama?');
    fireEvent.click(screen.getByText('Dua'));
    expect(screen.getByRole('status').textContent).toContain('Benar!');
    expect(screen.getByLabelText('Soal 1, benar')).toBeInTheDocument();
  });

  it('lewati soal, kembali lewat tombol Sebelumnya dan lewat nomor soal', async () => {
    tampilkan();
    await screen.findByText('Soal pertama?');
    fireEvent.click(screen.getByRole('button', { name: 'Lewati dulu' }));
    expect(screen.getByText('Soal kedua?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Soal sebelumnya' }));
    expect(screen.getByText('Soal pertama?')).toBeInTheDocument();
    const deret = screen.getByTestId('deret-nomor');
    fireEvent.click(within(deret).getByRole('button', { name: 'Soal 3, belum dijawab' }));
    expect(screen.getByText('Soal ketiga?')).toBeInTheDocument();
    expect(screen.getByText('Soal 3 dari 3')).toBeInTheDocument();
  });

  it('selesai dengan soal kosong: ditanya dulu; Kembali ke soal membuka soal kosong pertama', async () => {
    tampilkan();
    await screen.findByText('Soal pertama?');
    fireEvent.click(screen.getByLabelText('Soal 3, belum dijawab'));
    fireEvent.click(screen.getByText('Air'));
    fireEvent.click(screen.getByRole('button', { name: /Selesai & Lihat Hasil/ }));
    await waitFor(() => expect(screen.getByRole('alertdialog')).toBeInTheDocument());
    expect(screen.getByText('Masih ada 2 soal belum dijawab')).toBeInTheDocument();
    expect(screen.getByText(/Soal nomor 1, 2 belum dijawab/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'KEMBALI KE SOAL' }));
    await waitFor(() => expect(screen.getByText('Soal pertama?')).toBeInTheDocument());
    expect(saveQuizScore).not.toHaveBeenCalled();
  });

  it('Tetap selesai: soal kosong dihitung salah, pembahasan memakai huruf', async () => {
    tampilkan();
    await screen.findByText('Soal pertama?');
    fireEvent.click(screen.getByText('Tiga'));
    fireEvent.click(screen.getByLabelText('Soal 3, belum dijawab'));
    fireEvent.click(screen.getByText('Air'));
    fireEvent.click(screen.getByRole('button', { name: /Selesai & Lihat Hasil/ }));
    await waitFor(() => expect(screen.getByRole('alertdialog')).toBeInTheDocument());
    fireEvent.click(screen.getByRole('button', { name: 'TETAP SELESAI' }));
    await screen.findByText('Pembahasan Jawaban Salah');
    expect(saveQuizScore).toHaveBeenCalledWith('spring-restful-api', 33, false);
    expect(catatJawabanSalah).toHaveBeenCalledTimes(2);
    expect(screen.getByText('C. Tiga')).toBeInTheDocument();
    expect(screen.getByText('B. Dua')).toBeInTheDocument();
    expect(screen.getByText('Tidak dijawab')).toBeInTheDocument();
  });
});
