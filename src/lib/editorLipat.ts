import { RangeSetBuilder } from '@codemirror/state';
import { Decoration, ViewPlugin, type DecorationSet, type EditorView, type ViewUpdate } from '@codemirror/view';

/**
 * Baris kode yang terlalu panjang untuk layar HP dilipat ke bawah. Tanpa pengaturan ini, lipatannya mulai
 * dari kolom 0 sehingga kode terlihat terpotong dan indentasinya rusak. Di sini lipatan ikut menjorok sesuai
 * indentasi baris itu, ditambah 2 kolom supaya terlihat sebagai lanjutan.
 */
export function lebarIndentasi(baris: string, tab = 4): number {
  let n = 0;
  for (const c of baris) {
    if (c === ' ') n += 1;
    else if (c === '\t') n += tab;
    else break;
  }
  return n;
}

/** Jorok lipatan dalam satuan ch (dibatasi supaya baris sangat menjorok tetap punya ruang). */
export function jorokLipatan(baris: string): number {
  return Math.min(lebarIndentasi(baris), 16) + 2;
}

function bangun(view: EditorView): DecorationSet {
  const b = new RangeSetBuilder<Decoration>();
  for (const { from, to } of view.visibleRanges) {
    for (let pos = from; pos <= to; ) {
      const line = view.state.doc.lineAt(pos);
      const n = jorokLipatan(line.text);
      b.add(line.from, line.from, Decoration.line({ attributes: { style: `text-indent:-${n}ch;padding-left:calc(${n}ch + 6px)` } }));
      pos = line.to + 1;
    }
  }
  return b.finish();
}

export const lipatMenjorok = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = bangun(view);
    }
    update(u: ViewUpdate) {
      if (u.docChanged || u.viewportChanged) this.decorations = bangun(u.view);
    }
  },
  { decorations: (v) => v.decorations },
);
