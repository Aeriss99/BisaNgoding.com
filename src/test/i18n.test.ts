import { describe, it, expect, vi, afterEach } from 'vitest';
import en from '../i18n/en.json';
import id from '../i18n/id.json';
import coursesEn from '../../content-en/courses.json';
import courses from '../../content/courses.json';
import jalurId from '../../content/jalur-karier.json';
import jalurEn from '../../content-en/jalur-karier.json';

describe('i18n texts', () => {
  it('English and Indonesian have the same keys', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(id).sort());
  });

  it('every text is filled and placeholders match', () => {
    const ph = (s: string) => (s.match(/\{\{\w+\}\}/g) ?? []).sort().join(',');
    for (const k of Object.keys(id) as (keyof typeof id)[]) {
      expect(id[k].trim(), k).not.toBe('');
      expect((en as Record<string, string>)[k].trim(), k).not.toBe('');
      expect(ph((en as Record<string, string>)[k]), k).toBe(ph(id[k]));
    }
  });

  it('every class has English metadata', () => {
    const ids = (courses as { id: string }[]).map((c) => c.id).sort();
    expect(Object.keys(coursesEn).sort()).toEqual(ids);
    for (const [k, v] of Object.entries(coursesEn as Record<string, { title: string; description: string; ringkas: string }>)) {
      expect(v.title, k).toBeTruthy();
      expect(v.description, k).toBeTruthy();
      expect(v.ringkas, k).toBeTruthy();
      expect(v.title, k).not.toMatch(/^Kelas /);
    }
  });
});

describe('career paths in English', () => {
  it('has the same paths, stages and classes as Indonesian', () => {
    type J = { jalur: { id: string; tahap: { grup: { kelas: string; modul?: string }[][] }[] }[]; fondasi: { kelas: string }[] };
    const bentuk = (d: J) => d.jalur.map((j) => [j.id, j.tahap.map((t) => t.grup.map((g) => g.map((x) => `${x.kelas}:${x.modul ?? ''}`)))]);
    expect(bentuk(jalurEn as J)).toEqual(bentuk(jalurId as J));
    expect((jalurEn as J).fondasi.map((f) => f.kelas)).toEqual((jalurId as J).fondasi.map((f) => f.kelas).filter((k) => k !== 'english-it'));
  });
});

describe('content per language', () => {
  afterEach(async () => {
    const i18n = await import('../i18n');
    i18n.setLanguage('id', false);
    vi.resetModules();
  });

  it('English hides English for IT and uses English titles', async () => {
    vi.resetModules();
    localStorage.setItem('bn_bahasa', 'en');
    const i18n = await import('../i18n');
    i18n.setLanguage('en', false);
    const c = await import('../lib/content');
    expect(c.coursesData.some((x) => x.id === 'english-it')).toBe(false);
    expect(c.modulesData.some((m) => m.courseId === 'english-it')).toBe(false);
    expect(c.coursesData.find((x) => x.id === 'java')?.title).toBe('Java');
    expect(c.isIndonesianOnly('java')).toBe(!c.ENGLISH_COURSES.has('java'));
  }, 180000);

  it('Indonesian keeps every class', async () => {
    vi.resetModules();
    localStorage.setItem('bn_bahasa', 'id');
    const i18n = await import('../i18n');
    i18n.setLanguage('id', false);
    const c = await import('../lib/content');
    expect(c.coursesData.some((x) => x.id === 'english-it')).toBe(true);
    expect(c.coursesData.find((x) => x.id === 'java')?.title).toBe('Kelas Java');
    expect(c.isIndonesianOnly('java')).toBe(false);
  }, 180000);

  it('defaults to English when nothing is saved', async () => {
    vi.resetModules();
    localStorage.removeItem('bn_bahasa');
    const i18n = await import('../i18n');
    expect(i18n.storedLanguage()).toBe('en');
  });
});
