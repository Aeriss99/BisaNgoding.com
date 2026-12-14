import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { KonfirmasiProvider } from '../components/ui/DialogKonfirmasi';
import * as AuthContextModule from '../context/AuthContext';
import * as ProgressContextModule from '../context/ProgressContext';
import type { QuizQuestion } from '../types/schema';

// Satu soal Excel berkode, tanpa acak.
const SOAL: QuizQuestion[] = [
  { id: 'x-1', question: 'Apa yang tampil di B1?', code: 'A1: sby-02\nB1: =UPPER(A1)', options: ['SBY-02', 'Sby-02', 'sby-02', 'SBY-2'], answer: 0, explanation: 'UPPER.' },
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
      <MemoryRouter initialEntries={['/quiz/excel-teks']}>
        <Routes>
          <Route path="/quiz/:moduleId" element={<QuizPage />} />
        </Routes>
      </MemoryRouter>
    </KonfirmasiProvider>
  );
}

describe('Quiz modul Excel: soal berkode tampil sebagai lembar kerja', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('kepala kolom dan nomor baris, bukan editor kode', async () => {
    tampilkan();
    await screen.findByText('Apa yang tampil di B1?');
    const lembar = screen.getByTestId('lembar-soal');
    expect(within(lembar).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['', 'A', 'B', '1']);
    expect(lembar).toHaveTextContent('=UPPER(A1)');
    expect(document.querySelector('.cm-editor')).toBeNull();
  });
});
