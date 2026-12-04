import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { KonfirmasiProvider } from '../components/ui/DialogKonfirmasi';
import Profile from '../pages/Profile';
import * as AuthContextModule from '../context/AuthContext';
import * as ProgressContextModule from '../context/ProgressContext';
import { modulesData, getLessonsForModule } from '../lib/content';

const modulGit = modulesData
  .filter((m) => (m.courseId || 'java') === 'git' && m.status !== 'draft')
  .sort((a, b) => a.order - b.order);

describe('Pengaturan: reset per modul', () => {
  it('"Per modul" menampilkan modul yang sudah dimulai; Reset memanggil resetModul setelah konfirmasi', async () => {
    const resetModul = vi.fn();
    const resetKelas = vi.fn();
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({ user: null, isAdmin: false, masukGoogle: vi.fn(), isSupabaseConfigured: false } as any);
    vi.spyOn(ProgressContextModule, 'useProgress').mockReturnValue({
      progress: {
        completedLessons: getLessonsForModule(modulGit[0].id).map((l) => l.id),
        passedChecks: [],
        moduleStatus: {},
        quizScores: { [modulGit[0].id]: { score: 90, passed: true } },
        xp: 100,
        streak: 2,
        lastActiveDate: '2026-12-04',
      },
      importProgress: vi.fn(),
      toggleUnlockAll: vi.fn(),
      resetKelas,
      resetModul,
      streakHariIni: 2,
      syncStatus: '',
    } as any);

    render(
      <KonfirmasiProvider>
        <MemoryRouter>
          <Profile />
        </MemoryRouter>
      </KonfirmasiProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: /Reset per modul/ }));
    const daftar = screen.getByTestId('modul-git');
    const items = within(daftar).getAllByRole('listitem');
    expect(items).toHaveLength(1);
    expect(items[0].textContent).toContain(modulGit[0].title);
    expect(items[0].textContent).toContain('quiz 90');

    fireEvent.click(within(daftar).getByRole('button', { name: /^Reset Modul 1/ }));
    await waitFor(() => expect(screen.getByRole('alertdialog')).toBeInTheDocument());
    expect(screen.getByText(/Modul lain tetap terbuka/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'RESET MODUL' }));
    await waitFor(() => expect(resetModul).toHaveBeenCalledWith(modulGit[0].id));
    expect(resetKelas).not.toHaveBeenCalled();
  });
});
