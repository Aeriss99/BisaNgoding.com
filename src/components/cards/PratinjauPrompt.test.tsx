import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { PratinjauPrompt } from './PratinjauPrompt';

const CONTOH = [
  '## Tujuan',
  'Perbaiki satu bug lalu buat PR.',
  '',
  '## Langkah 1: Analisis',
  '- Baca `README.md`',
  '- **Jangan tambah pustaka baru**',
  '',
  '## Isi sendiri',
  '[tulis tujuan proyekmu di sini]',
].join('\n');

describe('Pratinjau prompt (blok ```prompt di materi)', () => {
  it('menampilkan teks apa adanya dan tampilan jadinya', () => {
    render(<PratinjauPrompt teks={CONTOH} />);
    expect(screen.getByText('Yang kamu ketik')).toBeTruthy();
    expect(screen.getByText('Tampilannya')).toBeTruthy();
    // Teks mentah tetap memuat tanda ## dan backtick.
    expect(screen.getByText((_, el) => el?.tagName === 'PRE' && el.textContent === CONTOH)).toBeTruthy();
    // Tampilan: ## menjadi judul, - menjadi poin, `...` menjadi kode, **...** menjadi tebal.
    const hasil = within(screen.getByTestId('pratinjau-prompt-hasil'));
    expect(hasil.getByRole('heading', { level: 2, name: 'Tujuan' })).toBeTruthy();
    expect(hasil.getByRole('heading', { level: 2, name: 'Langkah 1: Analisis' })).toBeTruthy();
    expect(hasil.getAllByRole('listitem').length).toBe(2);
    expect(hasil.getByText('README.md').tagName).toBe('CODE');
    expect(hasil.getByText('Jangan tambah pustaka baru').tagName).toBe('STRONG');
    // Isian berkurung siku tetap tampil sebagai teks biasa (bukan tautan, bukan garis).
    expect(hasil.getByText('[tulis tujuan proyekmu di sini]')).toBeTruthy();
    expect(hasil.queryByRole('separator')).toBeNull();
  });

  it('tombol Salin menyalin teks prompt utuh', async () => {
    const tulis = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: tulis }, configurable: true });
    render(<PratinjauPrompt teks={CONTOH} />);
    fireEvent.click(screen.getByRole('button', { name: 'Salin' }));
    expect(tulis).toHaveBeenCalledWith(CONTOH);
    expect(await screen.findByRole('button', { name: 'Tersalin' })).toBeTruthy();
  });
});
