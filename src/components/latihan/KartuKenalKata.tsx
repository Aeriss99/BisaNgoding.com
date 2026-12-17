import { useEffect } from 'react';
import { Volume2 } from 'lucide-react';
import { ucapkan, hentikanSuara, adaRekaman } from '../../lib/suara';

interface KartuKenalKataProps {
  word: string;
  meaning: string;
}

/**
 * Kenalan dengan kata baru sebelum dipakai di soal (permintaan Lingga 17 Des: pengguna belum tahu arti kata,
 * jadi langsung menerjemahkan membuat akurasi jatuh). Tidak dinilai.
 */
export function KartuKenalKata({ word, meaning }: KartuKenalKataProps) {
  useEffect(() => {
    void ucapkan(word);
    return () => hentikanSuara();
  }, [word]);

  return (
    <div className="max-w-2xl mx-auto w-full flex flex-col gap-6" data-testid="kenal-kata">
      <div>
        <span className="inline-block bg-[var(--color-primary)] border-2 border-black rounded-lg px-3 py-1 text-xs font-bold tracking-wide">
          KATA BARU
        </span>
        <h2 className="text-xl md:text-2xl font-space font-bold mt-3">Kenalan dulu dengan kata ini</h2>
      </div>
      <div className="bg-white brutal-border-3 rounded-2xl p-6 md:p-8 shadow-[6px_6px_0_#111] flex flex-col items-center gap-4 text-center">
        <div className="flex items-center gap-3">
          <span className="text-3xl md:text-4xl font-space font-extrabold">{word}</span>
          <button
            type="button"
            onClick={() => void ucapkan(word)}
            aria-label={`Dengarkan ${word}`}
            className="w-11 h-11 shrink-0 rounded-xl border-2 border-black bg-[var(--color-primary)] flex items-center justify-center shadow-[2px_2px_0_#111]"
          >
            <Volume2 className="w-5 h-5" />
          </button>
        </div>
        <div className="w-16 border-t-2 border-dashed border-gray-400" />
        <div className="flex items-center gap-3">
          <span className="text-lg md:text-xl font-bold text-gray-700">{meaning}</span>
          {adaRekaman(meaning, 'id') && (
            <button
              type="button"
              onClick={() => void ucapkan(meaning, false, 'id')}
              aria-label={`Dengarkan arti ${word}`}
              className="w-9 h-9 shrink-0 rounded-lg border-2 border-black bg-white flex items-center justify-center"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
      <p className="text-sm text-gray-600">Kata ini akan muncul di soal berikutnya. Kartu ini tidak dinilai.</p>
    </div>
  );
}
