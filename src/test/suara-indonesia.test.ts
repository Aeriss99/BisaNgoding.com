import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import rekamanId from '../data/rekaman-id.json';
import { adaRekaman, alamatRekaman, kunciSuara, suaraIndonesiaLaki, teksSuaraIndonesia } from '../lib/suara';
import type { Lesson } from '../types/schema';

/**
 * Suara bahasa Indonesia di kelas English (permintaan Lingga 17 Des): kalimat Indonesia ikut bisa didengar,
 * suaranya laki-laki. Rekaman dibuat dengan scripts/buat-rekaman.py (suara id-ID-ArdiNeural).
 */
const ROOT = path.resolve(__dirname, '../..');
const AUDIO = path.join(ROOT, 'public/audio/id');
const REKAMAN = rekamanId as Record<string, string>;

function semuaPelajaranLatihan(): { file: string; lesson: Lesson }[] {
  const dir = path.join(ROOT, 'content/english');
  const hasil: { file: string; lesson: Lesson }[] = [];
  for (const folder of fs.readdirSync(dir)) {
    const p = path.join(dir, folder);
    if (!fs.statSync(p).isDirectory()) continue;
    for (const f of fs.readdirSync(p)) {
      if (!f.startsWith('lesson-') || !f.endsWith('.json')) continue;
      const lesson = JSON.parse(fs.readFileSync(path.join(p, f), 'utf8')) as Lesson;
      if (lesson.mode === 'latihan') hasil.push({ file: `${folder}/${f}`, lesson });
    }
  }
  return hasil;
}

const suara = (name: string, lang: string) => ({ name, lang }) as SpeechSynthesisVoice;

describe('Suara Indonesia laki-laki', () => {
  it('memilih suara Indonesia laki-laki saja, tidak pernah suara perempuan', () => {
    expect(suaraIndonesiaLaki([suara('Google Bahasa Indonesia', 'id-ID'), suara('Microsoft Ardi Online (Natural)', 'id-ID')])?.name).toContain('Ardi');
    expect(suaraIndonesiaLaki([suara('Microsoft Andika - Indonesian', 'id-ID')])?.name).toContain('Andika');
    expect(suaraIndonesiaLaki([suara('Damayanti', 'id-ID'), suara('Microsoft Gadis Online (Natural)', 'id-ID'), suara('Google Bahasa Indonesia', 'id_ID')])).toBeUndefined();
    expect(suaraIndonesiaLaki([suara('Microsoft Guy Online (Natural)', 'en-US')])).toBeUndefined();
  });

  it('alamat rekaman Indonesia ada di folder audio/id, terpisah dari bahasa Inggris', () => {
    const [kunci, nama] = Object.entries(REKAMAN)[0] ?? [];
    if (kunci) expect(alamatRekaman(kunci, 'id')).toMatch(new RegExp(`audio/id/${nama}\\.mp3\\?v=1$`));
    expect(alamatRekaman('kalimat yang tidak pernah direkam', 'id')).toBeNull();
  });

  it('teks yang dibacakan: soal id-en dan kolom kanan pasangan kata', () => {
    const lesson = {
      cards: [
        { type: 'translate_tiles', direction: 'id-en', prompt: 'Selamat pagi!', tiles: [], answers: [['Good', 'morning']] },
        { type: 'translate_tiles', direction: 'en-id', prompt: 'Good night!', tiles: [], answers: [['Selamat', 'malam']] },
        { type: 'type_translation', direction: 'id-en', prompt: 'Saya lapar.', answers: ['I am hungry'] },
        { type: 'match_pairs', pairs: [{ en: 'hello', id: 'halo' }] },
      ],
    } as unknown as Lesson;
    expect(teksSuaraIndonesia(lesson)).toEqual(['Selamat pagi!', 'Saya lapar.', 'halo']);
  });
});

describe('Rekaman suara bahasa Indonesia', () => {
  it('setiap entri di rekaman-id.json punya file MP3', () => {
    const hilang = Object.entries(REKAMAN).filter(([, f]) => !fs.existsSync(path.join(AUDIO, `${f}.mp3`)));
    expect(hilang.map(([k]) => k)).toEqual([]);
  });

  it('tidak ada file MP3 yatim di public/audio/id', () => {
    const dipakai = new Set(Object.values(REKAMAN).map((f) => `${f}.mp3`));
    const yatim = fs.readdirSync(AUDIO).filter((f) => f.endsWith('.mp3') && !dipakai.has(f));
    expect(yatim).toEqual([]);
  });

  it('semua kalimat Indonesia yang diputar di pelajaran latihan punya rekaman', () => {
    const kurang: string[] = [];
    for (const { file, lesson } of semuaPelajaranLatihan()) {
      for (const t of teksSuaraIndonesia(lesson)) {
        if (kunciSuara(t) && !adaRekaman(t, 'id')) kurang.push(`${file}: "${t}"`);
      }
    }
    expect(kurang.length, kurang.slice(0, 20).join('\n')).toBe(0);
  });
});
