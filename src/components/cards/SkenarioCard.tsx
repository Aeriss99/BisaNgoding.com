import { useState } from 'react';
import { CheckCircle, AlertTriangle, Check } from 'lucide-react';
import type { SkenarioCard, PanduanLaptopCard } from '../../types/schema';
import { Teks } from './PraktikTerminalCard';

/**
 * Kartu skenario kerja: cerita singkat, lalu satu sampai tiga keputusan. Setiap pilihan menampilkan
 * akibatnya. Pilihan yang kurang tepat boleh diulang; langkah berikutnya terbuka setelah pilihan
 * terbaik ditemukan. Setelah langkah terakhir, penutup tampil dan onSuccess dipanggil.
 */
export function SkenarioCardComponent({ card, onSuccess }: { card: SkenarioCard; onSuccess: (attempts: number) => void }) {
  const [ke, setKe] = useState(0);
  /** Pilihan yang sudah dicoba di setiap langkah, berurutan. */
  const [dicoba, setDicoba] = useState<number[][]>(() => card.langkah.map(() => []));
  const [selesai, setSelesai] = useState(false);

  const pilih = (i: number) => {
    if (selesai) return;
    const baru = dicoba.map((d, n) => (n === ke && !d.includes(i) ? [...d, i] : d));
    setDicoba(baru);
    if (card.langkah[ke].pilihan[i].terbaik && ke === card.langkah.length - 1) {
      setSelesai(true);
      const percobaan = baru.reduce((n, d) => n + d.length, 0);
      onSuccess(percobaan === card.langkah.length ? 1 : 2);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="border-2 border-[var(--color-text-main)] rounded-xl bg-[#fff7d6] p-4 shadow-[3px_3px_0_var(--color-text-main)]">
        <div className="font-mono text-[12px] font-bold tracking-[0.5px] uppercase text-[#5a5a5a] mb-1">{card.judul}</div>
        <p className="m-0 text-[14px] font-bold mb-2">
          <Teks teks={card.peran} />
        </p>
        <p className="m-0 text-[15px] leading-[1.6] whitespace-pre-line">
          <Teks teks={card.situasi} />
        </p>
      </div>

      {card.langkah.slice(0, ke + 1).map((l, n) => {
        const coba = dicoba[n];
        const terakhir = coba[coba.length - 1];
        const ketemu = terakhir !== undefined && l.pilihan[terakhir].terbaik;
        return (
          <section key={n} aria-label={`Keputusan ${n + 1}`} className="flex flex-col gap-2.5">
            <h3 className="m-0 font-bold text-[17px] leading-[1.4]">
              {card.langkah.length > 1 && <span className="font-mono text-[13px] text-[#5a5a5a] mr-1.5">{n + 1}/{card.langkah.length}</span>}
              <Teks teks={l.pertanyaan} />
            </h3>
            {l.pilihan.map((p, i) => {
              const sudah = coba.includes(i);
              const warna = !sudah ? 'bg-white' : p.terbaik ? 'bg-[#d8f3e3] border-[var(--color-success)]' : 'bg-[#fbe3e3] opacity-80';
              return (
                <button
                  key={i}
                  type="button"
                  disabled={ketemu || n < ke}
                  onClick={() => pilih(i)}
                  className={`w-full text-left p-3.5 rounded-xl brutal-btn font-medium text-[15px] leading-[1.5] [overflow-wrap:anywhere] disabled:cursor-default ${warna}`}
                >
                  <Teks teks={p.teks} />
                </button>
              );
            })}
            {terakhir !== undefined && (
              <div
                role="status"
                className={`rounded-xl border-2 border-[var(--color-text-main)] p-4 text-[15px] leading-[1.6] ${ketemu ? 'bg-[var(--color-success)] text-white' : 'bg-[#FFE838]'}`}
              >
                <div className="font-space font-bold flex items-center gap-2 mb-1">
                  {ketemu ? <CheckCircle className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                  {ketemu ? 'Keputusan yang tepat' : 'Akibatnya kurang baik. Coba pilihan lain.'}
                </div>
                <Teks teks={l.pilihan[terakhir].akibat} />
              </div>
            )}
            {ketemu && n === ke && n < card.langkah.length - 1 && (
              <button
                type="button"
                onClick={() => setKe(ke + 1)}
                className="self-start px-4 py-2.5 rounded-xl brutal-btn bg-[var(--color-primary)] font-bold"
              >
                Lanjut ke kejadian berikutnya
              </button>
            )}
          </section>
        );
      })}

      {selesai && (
        <div className="border-2 border-[var(--color-text-main)] rounded-xl bg-white p-4 shadow-[3px_3px_0_var(--color-text-main)] text-[15px] leading-[1.6]">
          <div className="font-mono text-[12px] font-bold tracking-[0.5px] uppercase text-[#5a5a5a] mb-1">Pelajarannya</div>
          <Teks teks={card.penutup} />
        </div>
      )}
    </div>
  );
}

const KUNCI_PANDUAN = 'bn_panduan_laptop';

function bacaCentang(judul: string): number[] {
  try {
    const semua = JSON.parse(localStorage.getItem(KUNCI_PANDUAN) || '{}');
    return Array.isArray(semua[judul]) ? semua[judul] : [];
  } catch {
    return [];
  }
}

function simpanCentang(judul: string, isi: number[]) {
  try {
    const semua = JSON.parse(localStorage.getItem(KUNCI_PANDUAN) || '{}');
    semua[judul] = isi;
    localStorage.setItem(KUNCI_PANDUAN, JSON.stringify(semua));
  } catch {
    /* penyimpanan tidak tersedia: centang hanya bertahan selama halaman terbuka */
  }
}

/** Panduan yang dikerjakan di laptop sendiri. Tidak dinilai; centang hanya pengingat untuk pengguna. */
export function PanduanLaptopCardComponent({ card }: { card: PanduanLaptopCard }) {
  const [centang, setCentang] = useState<number[]>(() => bacaCentang(card.judul));
  const ubah = (i: number) => {
    const baru = centang.includes(i) ? centang.filter((x) => x !== i) : [...centang, i];
    setCentang(baru);
    simpanCentang(card.judul, baru);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="border-2 border-[var(--color-text-main)] rounded-xl bg-white p-4 shadow-[3px_3px_0_var(--color-text-main)]">
        <div className="font-mono text-[12px] font-bold tracking-[0.5px] uppercase text-[#5a5a5a] mb-1">{card.judul}</div>
        <p className="m-0 text-[15px] leading-[1.6] whitespace-pre-line">
          <Teks teks={card.pembuka} />
        </p>
        <div className="mt-3 text-[14px] font-bold">Siapkan dulu:</div>
        <ul className="m-0 mt-1 pl-5 text-[14px] leading-[1.6] list-disc">
          {card.syarat.map((s, i) => (
            <li key={i}>
              <Teks teks={s} />
            </li>
          ))}
        </ul>
      </div>

      <ol className="m-0 p-0 list-none flex flex-col gap-3">
        {card.langkah.map((l, i) => {
          const sudah = centang.includes(i);
          return (
            <li key={i} className="border-2 border-[var(--color-text-main)] rounded-xl bg-white overflow-hidden">
              <label className="flex gap-3 items-start p-3.5 cursor-pointer">
                <input type="checkbox" checked={sudah} onChange={() => ubah(i)} className="sr-only" aria-label={`Langkah ${i + 1} sudah dicoba`} />
                <span
                  aria-hidden="true"
                  className={`shrink-0 w-6 h-6 mt-0.5 rounded-md border-2 border-[var(--color-text-main)] flex items-center justify-center ${sudah ? 'bg-[var(--color-success)] text-white' : 'bg-white'}`}
                >
                  {sudah ? <Check className="w-4 h-4" /> : <span className="font-mono text-[12px] font-bold">{i + 1}</span>}
                </span>
                <span className="text-[15px] leading-[1.55] whitespace-pre-line">
                  <Teks teks={l.teks} />
                </span>
              </label>
              {l.kode && (
                <pre className="m-0 px-4 py-3 bg-[#1d1d1b] text-[#f5f1e6] font-mono text-[13px] leading-[20px] whitespace-pre overflow-x-auto">{l.kode}</pre>
              )}
              {l.hasil && (
                <div className="border-t-2 border-[#111]">
                  <div className="px-4 pt-2 font-mono text-[12px] text-[#7ee2a8] bg-[#1d1d1b]">Kira-kira hasilnya</div>
                  <pre className="m-0 px-4 pb-3 pt-1 bg-[#1d1d1b] text-[#f5f1e6] font-mono text-[13px] leading-[20px] whitespace-pre overflow-x-auto">{l.hasil}</pre>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <p className="m-0 text-[14px] text-[#5a5a5a]" role="status">
        {centang.length} dari {card.langkah.length} langkah sudah dicoba. Panduan ini tidak dinilai; kamu boleh lanjut kapan saja.
      </p>
      <div className="border-2 border-[var(--color-text-main)] rounded-xl bg-[#fff7d6] p-4 text-[15px] leading-[1.6]">
        <Teks teks={card.penutup} />
      </div>
    </div>
  );
}
