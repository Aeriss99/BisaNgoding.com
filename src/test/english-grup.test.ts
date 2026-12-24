import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { judulGrupEnglish } from '../lib/kelas';

const modules = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../../content/english/modules.json'), 'utf8'),
) as { id: string; requires?: string; order: number; status: string }[];

describe('Grup modul English', () => {
  it('judul grup dari awalan id', () => {
    expect(judulGrupEnglish('en-d1')).toBe('English Dasar');
    expect(judulGrupEnglish('en-u9')).toBe('English untuk Dunia IT');
    expect(judulGrupEnglish('en-m1')).toBe('English Menengah (B1)');
    expect(judulGrupEnglish('en-l3')).toBe('English Lanjut (B2)');
    expect(judulGrupEnglish('en-h6')).toBe('English Mahir (C1)');
    expect(judulGrupEnglish('java-dasar')).toBeNull();
  });

  it('setiap modul English punya grup', () => {
    for (const m of modules) expect(judulGrupEnglish(m.id), m.id).not.toBeNull();
  });

  it('modul di dalam satu grup berurutan dan saling membuka', () => {
    for (const awal of ['m', 'l', 'h', 'u']) {
      const grup = modules.filter((m) => m.id.startsWith(`en-${awal}`)).sort((a, b) => a.order - b.order);
      grup.forEach((m, i) => {
        if (i > 0) expect(m.requires, m.id).toBe(grup[i - 1].id);
      });
    }
  });

  it('Menengah dibuka setelah Dasar terakhir, Lanjut setelah Menengah terakhir, Mahir setelah Lanjut terakhir', () => {
    const terakhir = (awal: string) => modules.filter((m) => m.id.startsWith(`en-${awal}`)).sort((a, b) => b.order - a.order)[0]?.id;
    const pertama = (awal: string) => modules.filter((m) => m.id.startsWith(`en-${awal}`)).sort((a, b) => a.order - b.order)[0];
    if (pertama('m')) expect(pertama('m').requires).toBe(terakhir('d'));
    if (pertama('l')) expect(pertama('l').requires).toBe(terakhir('m'));
    if (pertama('h')) expect(pertama('h').requires).toBe(terakhir('l'));
  });
});
