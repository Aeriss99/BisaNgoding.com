import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { susunLatihan, jumlahDinilai, type KartuLatihan } from '../lib/latihan';
import type { Lesson } from '../types/schema';

const lesson = {
  newWords: [
    { word: 'bag', meaning: 'tas' },
    { word: 'his', meaning: 'miliknya (laki-laki)' },
    { word: 'zebra', meaning: 'zebra' },
  ],
  cards: [
    { type: 'type_translation', direction: 'id-en', prompt: 'Ini tasnya.', answers: ['This is his bag'] },
    { type: 'translate_tiles', direction: 'en-id', prompt: 'This is his bag.', tiles: [], answers: [['Ini', 'tasnya']] },
    { type: 'match_pairs', pairs: [{ en: 'bag', id: 'tas' }] },
    { type: 'multiple_choice', question: 'Arti "his"?', options: ['miliknya', 'milikku'], answer: 0 },
    { type: 'translate_tiles', direction: 'id-en', prompt: 'Tas saya.', tiles: [], answers: [['My', 'bag']] },
    { type: 'listen_tiles', text: 'My bag', tiles: [], answers: [['My', 'bag']] },
    { type: 'type_translation', direction: 'en-id', prompt: 'My bag.', answers: ['Tas saya'] },
  ],
} as unknown as Lesson;

const jenis = (k: KartuLatihan) => (k.type === 'kenal_kata' ? `kenal:${k.word}` : 'direction' in k ? `${k.type}:${k.direction}` : k.type);

describe('susunLatihan', () => {
  it('mengurutkan soal dari mudah ke sulit dan mengenalkan kata baru sebelum dipakai', () => {
    expect(susunLatihan(lesson).map(jenis)).toEqual([
      'kenal:zebra', // tidak dipakai di soal mana pun: dikenalkan di awal
      'kenal:bag',
      'match_pairs',
      'kenal:his',
      'multiple_choice',
      'translate_tiles:en-id',
      'listen_tiles',
      'translate_tiles:id-en',
      'type_translation:en-id',
      'type_translation:id-en',
    ]);
  });

  it('kartu kenalan tidak dihitung sebagai soal', () => {
    expect(jumlahDinilai(susunLatihan(lesson))).toBe(7);
  });

  it('kata dicocokkan utuh, bukan potongan kata lain', () => {
    const l = { newWords: [{ word: 'is', meaning: 'adalah' }], cards: [
      { type: 'multiple_choice', question: 'This?', options: ['a', 'b'], answer: 0 },
      { type: 'translate_tiles', direction: 'en-id', prompt: 'It is.', tiles: [], answers: [['Itu']] },
    ] } as unknown as Lesson;
    expect(susunLatihan(l).map(jenis)).toEqual(['multiple_choice', 'kenal:is', 'translate_tiles:en-id']);
  });

  it('semua pelajaran English: setiap soal tetap ada dan setiap kata baru dikenalkan sekali', () => {
    const akar = path.resolve(__dirname, '../../content/english');
    for (const folder of fs.readdirSync(akar)) {
      const dir = path.join(akar, folder);
      if (!fs.statSync(dir).isDirectory()) continue;
      for (const f of fs.readdirSync(dir).filter((x) => /^lesson-.*\.json$/.test(x))) {
        const l = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as Lesson;
        if (l.mode !== 'latihan') continue;
        const k = susunLatihan(l);
        expect(jumlahDinilai(k), `${folder}/${f}`).toBe(l.cards.length);
        expect(k.filter((x) => x.type === 'kenal_kata').length, `${folder}/${f}`).toBe((l.newWords ?? []).length);
      }
    }
  });
});
