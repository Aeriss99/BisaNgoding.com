import { useState } from 'react';

interface KalimatBerartiProps {
  kalimat: string;
  newWords?: { word: string; meaning: string }[];
  glossary?: Record<string, string>;
  /** Tampilkan petunjuk "ketuk kata" (dipakai di soal kalimat pertama pelajaran). */
  petunjuk?: boolean;
}

export function KalimatBerarti({ kalimat, newWords = [], glossary = {}, petunjuk = false }: KalimatBerartiProps) {
  // Pecah kalimat jadi array kata (dengan tetap menjaga tanda baca)
  const tokens = kalimat.split(/(\s+)/);
  const [popover, setPopover] = useState<{ word: string, meaning: string, index: number } | null>(null);

  // We want to match up to 3 words from glossary (frasa terpanjang dulu)
  // We'll iterate through words and check if word[i..i+3] is in glossary
  
  const wordsOnly = tokens.filter(t => t.trim().length > 0);
  // Match index mapping
  const matchInfo: Record<number, { length: number, meaning: string, isNew: boolean }> = {};
  
  for (let i = 0; i < wordsOnly.length; i++) {
    if (matchInfo[i]) continue; // already matched as part of a phrase

    // try length 3, 2, 1
    for (let len = 3; len >= 1; len--) {
      if (i + len > wordsOnly.length) continue;
      
      const phrase = wordsOnly.slice(i, i + len).join(' ');
      // clean punctuation for dictionary lookup
      const cleanPhrase = phrase.toLowerCase().replace(/[.,!?]/g, '');
      
      // Kata baru dicek lebih dulu: kata baru selalu ada juga di glossary, jadi kalau glossary dicek dulu
      // kata baru tidak pernah ditandai.
      const nw = newWords.find(nw => nw.word.toLowerCase() === cleanPhrase);
      const meaning = nw ? nw.meaning : glossary[cleanPhrase];
      const isNew = Boolean(nw);
      
      if (meaning) {
        for (let j = 0; j < len; j++) {
          matchInfo[i + j] = { length: len, meaning, isNew };
        }
        break; // stop checking shorter lengths
      }
    }
  }

  let wordIndex = -1;
  const adaKataBerarti = Object.keys(matchInfo).length > 0;

  // Kalimat ditulis sebagai teks biasa (bukan flex) supaya saat disalin spasinya tetap satu baris,
  // bukan satu kata per baris.
  return (
    <div className="flex flex-col gap-2">
      <p className="relative text-xl font-bold font-space leading-relaxed">
        {tokens.map((token, i) => {
          if (!token.trim()) return token;
          wordIndex++;
          const info = matchInfo[wordIndex];
          if (!info) return <span key={i}>{token}</span>;
          return (
            <span
              key={i}
              role="button"
              tabIndex={0}
              className={`relative cursor-pointer border-b-2 border-dotted ${info.isNew ? 'bg-yellow-100 border-black' : 'border-gray-400'}`}
              onClick={() => setPopover(popover?.index === i ? null : { word: token, meaning: info.meaning, index: i })}
              onKeyDown={(e) => {
                if (e.key === ' ') {
                  e.preventDefault();
                  setPopover(popover?.index === i ? null : { word: token, meaning: info.meaning, index: i });
                }
              }}
            >
              {token}
              {popover?.index === i && (
                <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-[200px] bg-[var(--color-text-main)] text-white text-sm px-3 py-1.5 rounded-lg shadow-lg z-10 font-sans font-medium text-center select-none">
                  {info.meaning}
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-[var(--color-text-main)] rotate-45"></span>
                </span>
              )}
            </span>
          );
        })}
      </p>
      {petunjuk && adaKataBerarti && (
        <p className="text-sm text-gray-600 font-medium select-none">Ketuk kata bergaris untuk lihat artinya.</p>
      )}
    </div>
  );
}
