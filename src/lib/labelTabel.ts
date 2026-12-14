/**
 * Plugin rehype kecil: setiap sel tabel (td) diberi atribut data-label berisi judul kolomnya.
 * Dipakai kelas Java di HP: baris tabel ditumpuk ke bawah, judul kolom tampil di atas isinya,
 * jadi kolom penjelasan tidak tersembunyi di kanan layar.
 */
type Simpul = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: Simpul[];
};

const teks = (n: Simpul): string => (n.type === 'text' ? n.value ?? '' : (n.children ?? []).map(teks).join(''));

const cari = (n: Simpul, tag: string): Simpul[] =>
  (n.children ?? []).flatMap((c) => (c.type === 'element' && c.tagName === tag ? [c] : cari(c, tag)));

export function rehypeLabelTabel() {
  return (pohon: Simpul) => {
    const jalan = (n: Simpul) => {
      if (n.type === 'element' && n.tagName === 'table') {
        const judul = cari(n, 'th').map((th) => teks(th).trim());
        for (const tr of cari(n, 'tr')) {
          let i = 0;
          for (const sel of tr.children ?? []) {
            if (sel.type !== 'element' || sel.tagName !== 'td') continue;
            sel.properties = { ...sel.properties, dataLabel: judul[i] ?? '' };
            i++;
          }
        }
        return;
      }
      (n.children ?? []).forEach(jalan);
    };
    jalan(pohon);
  };
}
