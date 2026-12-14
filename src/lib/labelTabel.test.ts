import { describe, it, expect } from 'vitest';
import { rehypeLabelTabel } from './labelTabel';

const el = (tagName: string, children: object[] = []) => ({ type: 'element', tagName, properties: {}, children });
const tx = (value: string) => ({ type: 'text', value });

describe('rehypeLabelTabel', () => {
  it('setiap sel td diberi data-label sesuai judul kolomnya (teks di dalam kode ikut terbaca)', () => {
    const tabel = el('table', [
      el('thead', [el('tr', [el('th', [tx('Kode')]), el('th', [el('code', [tx('i < 2')]), tx('?')])])]),
      el('tbody', [el('tr', [el('td', [tx('a')]), el('td', [tx('b')])]), el('tr', [el('td', [tx('c')]), el('td', [tx('d')])])]),
    ]);
    const pohon = { type: 'root', children: [tabel] };
    rehypeLabelTabel()(pohon);
    const td = (tabel.children[1] as { children: { children: { properties: Record<string, unknown> }[] }[] }).children.flatMap((tr) => tr.children);
    expect(td.map((t) => t.properties.dataLabel)).toEqual(['Kode', 'i < 2?', 'Kode', 'i < 2?']);
  });
});
