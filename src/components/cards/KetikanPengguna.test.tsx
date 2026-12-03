import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import type { PraktikJavaCard } from '../../types/schema';

vi.mock('./CodeEditor', () => ({
  CodeEditor: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <textarea aria-label="kode" value={value} onChange={(e) => onChange(e.target.value)} />
  ),
}));
const { runJavaCode } = vi.hoisted(() => ({ runJavaCode: vi.fn() }));
vi.mock('../../lib/javaRunner', () => ({ runJavaCode, resetJavaRunner: vi.fn(), initCheerpJ: vi.fn() }));

import { RunnableCardComponent } from './InteractiveCards';
import { PraktikJavaCardComponent } from './PraktikJavaCard';

describe('Ketikan pengguna (Scanner dengan System.in)', () => {
  beforeEach(() => {
    runJavaCode.mockReset();
    runJavaCode.mockResolvedValue({ stdout: 'ok', stderr: '', exitCode: 0 });
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: (q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false }),
    });
  });

  it('contoh kode menampilkan kotak ketikan yang bisa diubah dan mengirimnya saat dijalankan', async () => {
    render(<RunnableCardComponent card={{ type: 'runnable', code: 'kode', input: 'Budi\n20' }} />);
    const kotak = screen.getByLabelText('Ketikan pengguna') as HTMLTextAreaElement;
    expect(kotak.value).toBe('Budi\n20');
    fireEvent.change(kotak, { target: { value: 'Sari\n17' } });
    await act(async () => {
      fireEvent.click(screen.getByText('Jalankan Kode'));
    });
    expect(runJavaCode).toHaveBeenCalledWith('kode', 'Sari\n17', expect.any(Function));
  });

  it('contoh kode tanpa input tidak menampilkan kotak ketikan', () => {
    render(<RunnableCardComponent card={{ type: 'runnable', code: 'kode' }} />);
    expect(screen.queryByLabelText('Ketikan pengguna')).toBeNull();
  });

  it('praktik menampilkan ketikan pengguna di contoh dan di tugas, lalu mengirimnya saat dijalankan', async () => {
    const kartu: PraktikJavaCard = {
      type: 'praktik_java',
      judul: 'Kasir Warung 30: tes',
      pembuka: 'Tes.',
      langkah: [
        { arahan: 'Lihat aku.', jawaban: 'A', keluaran: 'Kopi x2', input: 'Kopi\n2', otomatis: true, petunjuk: '' },
        { arahan: 'Giliranmu.', jawaban: 'B', keluaran: 'Total: 10000', input: 'Kopi\n2\n4000 3', petunjuk: 'x' },
      ],
      penutup: 'Selesai.',
    };
    render(<PraktikJavaCardComponent card={kartu} onSuccess={() => {}} />);
    expect(screen.getAllByText('Ketikan pengguna (dikirim otomatis saat Jalankan)').length).toBe(2);
    expect(screen.getByText(/4000 3/)).toBeInTheDocument();
    runJavaCode.mockResolvedValueOnce({ stdout: 'Total: 10000', stderr: '', exitCode: 0 });
    fireEvent.change(screen.getByLabelText('kode'), { target: { value: 'B' } });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /Jalankan/ }));
    });
    expect(runJavaCode).toHaveBeenCalledWith('B', 'Kopi\n2\n4000 3', expect.any(Function));
  });
});
