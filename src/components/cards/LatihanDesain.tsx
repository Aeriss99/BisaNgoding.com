import { useMemo, useRef, useState } from 'react';
import { CheckCircle, AlertTriangle, ArrowUp, ArrowDown, GripVertical, X } from 'lucide-react';
import type { PilihDesainCard, CariMasalahCard, SusunAlurCard, KelompokkanCard, CekKontrasCard } from '../../types/schema';
import { Teks } from './PraktikTerminalCard';
import {
  acakBukanUrut,
  posisiSalah,
  pindahkan,
  itemSalah,
  daerahTerkena,
  pilihanLolos,
  samaPersis,
  rasioKontras,
} from '../../lib/latihanDesain';

/**
 * Latihan desain Kelas UI/UX. Semua kartu dinilai otomatis, boleh dicoba lagi, dan memanggil onSuccess
 * (1 = benar di percobaan pertama, 2 = setelah mencoba lagi) supaya tombol Lanjut terbuka.
 */

type Props<T> = { card: T; onSuccess: (attempts: number) => void };

function Kotak({ benar, judul, children }: { benar: boolean; judul: string; children: React.ReactNode }) {
  return (
    <div
      role="status"
      className={`rounded-xl border-2 border-[var(--color-text-main)] p-4 text-[15px] leading-[1.6] ${benar ? 'bg-[var(--color-success)] text-white' : 'bg-[#FFE838]'}`}
    >
      <div className="font-space font-bold flex items-center gap-2 mb-1">
        {benar ? <CheckCircle className="w-5 h-5 shrink-0" /> : <AlertTriangle className="w-5 h-5 shrink-0" />}
        {judul}
      </div>
      {children}
    </div>
  );
}

function Pertanyaan({ teks }: { teks: string }) {
  return (
    <p className="m-0 font-bold text-[17px] leading-[1.45]">
      <Teks teks={teks} />
    </p>
  );
}

const TOMBOL_PERIKSA =
  'self-start px-5 py-3 rounded-xl brutal-btn bg-[var(--color-primary)] font-bold text-[15px] disabled:opacity-50 disabled:cursor-not-allowed';

// ------------------------------------------------------------------------------------------- pilih_desain

export function PilihDesainCardComponent({ card, onSuccess }: Props<PilihDesainCard>) {
  const [dicoba, setDicoba] = useState<number[]>([]);
  const terakhir = dicoba[dicoba.length - 1];
  const selesai = terakhir !== undefined && card.pilihan[terakhir].benar === true;

  const pilih = (i: number) => {
    if (selesai) return;
    const baru = [...dicoba.filter((x) => x !== i), i];
    setDicoba(baru);
    if (card.pilihan[i].benar) onSuccess(baru.length === 1 ? 1 : 2);
  };

  return (
    <div className="flex flex-col gap-4" data-testid="pilih-desain">
      <Pertanyaan teks={card.pertanyaan} />
      <div className={`grid gap-3 grid-cols-1 ${card.pilihan.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
        {card.pilihan.map((p, i) => {
          const sudah = dicoba.includes(i);
          const warna = !sudah ? 'bg-white' : p.benar ? 'bg-[#d8f3e3] border-[var(--color-success)]' : 'bg-[#fbe3e3]';
          return (
            <button
              key={i}
              type="button"
              disabled={selesai}
              onClick={() => pilih(i)}
              aria-label={`Desain ${p.label}`}
              className={`flex flex-col gap-2 p-2.5 rounded-xl brutal-btn text-left disabled:cursor-default disabled:opacity-100 ${warna}`}
            >
              <span className="font-space font-bold text-[15px]">Desain {p.label}</span>
              <img src={p.gambar} alt={p.alt} className="w-full h-auto max-h-[60vh] sm:max-h-[480px] object-contain rounded-lg border border-[#d9d2c3] bg-white" />
            </button>
          );
        })}
      </div>
      {terakhir !== undefined && (
        <Kotak benar={selesai} judul={selesai ? `Benar, desain ${card.pilihan[terakhir].label} lebih baik` : `Desain ${card.pilihan[terakhir].label} masih bermasalah. Coba yang lain.`}>
          <Teks teks={card.pilihan[terakhir].penjelasan} />
        </Kotak>
      )}
    </div>
  );
}

// ------------------------------------------------------------------------------------------- cari_masalah

export function CariMasalahCardComponent({ card, onSuccess }: Props<CariMasalahCard>) {
  const [ketemu, setKetemu] = useState<number[]>([]);
  const [salah, setSalah] = useState(0);
  const [pesan, setPesan] = useState<{ benar: boolean; judul: string; isi: string } | null>(null);
  const gambar = useRef<HTMLDivElement>(null);
  const selesai = ketemu.length === card.masalah.length;

  const ketuk = (e: React.MouseEvent<HTMLDivElement>) => {
    if (selesai || !gambar.current) return;
    const r = gambar.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    const i = daerahTerkena(x, y, card.masalah);
    if (i < 0) {
      setSalah((n) => n + 1);
      setPesan({ benar: false, judul: 'Bagian ini sudah baik. Cari yang lain.', isi: card.petunjuk });
      return;
    }
    if (ketemu.includes(i)) {
      setPesan({ benar: true, judul: `Sudah ditemukan: ${card.masalah[i].judul}`, isi: card.masalah[i].penjelasan });
      return;
    }
    const baru = [...ketemu, i];
    setKetemu(baru);
    setPesan({ benar: true, judul: `Ketemu: ${card.masalah[i].judul}`, isi: card.masalah[i].penjelasan });
    if (baru.length === card.masalah.length) onSuccess(salah === 0 ? 1 : 2);
  };

  return (
    <div className="flex flex-col gap-4" data-testid="cari-masalah">
      <Pertanyaan teks={card.pertanyaan} />
      <div className="font-mono text-[13px] font-bold">
        Ditemukan {ketemu.length} dari {card.masalah.length} masalah
      </div>
      <div className="flex justify-center">
        <div
          ref={gambar}
          onClick={ketuk}
          className="relative inline-block cursor-crosshair select-none rounded-lg border-2 border-[var(--color-text-main)] overflow-hidden bg-white max-w-full"
        >
          <img src={card.gambar} alt={card.alt} draggable={false} className="block w-full max-w-[420px] h-auto" />
          {card.masalah.map((m, i) =>
            ketemu.includes(i) ? (
              <div
                key={i}
                data-testid="daerah-ketemu"
                className="absolute border-[3px] border-[#e03131] rounded-md bg-[#e03131]/10 pointer-events-none flex items-start justify-end"
                style={{ left: `${m.x}%`, top: `${m.y}%`, width: `${m.w}%`, height: `${m.h}%` }}
              >
                <span className="m-0.5 w-6 h-6 rounded-full bg-[#e03131] text-white font-bold text-[13px] flex items-center justify-center">
                  {ketemu.indexOf(i) + 1}
                </span>
              </div>
            ) : null
          )}
        </div>
      </div>
      {/* Tombol cadangan untuk pembaca layar: daerah masalah tidak terlihat sebelum ditemukan. */}
      <p className="sr-only">Ketuk bagian gambar yang menurutmu bermasalah.</p>
      {pesan && (
        <Kotak benar={pesan.benar} judul={pesan.judul}>
          <Teks teks={pesan.isi} />
        </Kotak>
      )}
      {selesai && (
        <div className="border-2 border-[var(--color-text-main)] rounded-xl bg-white p-4 text-[15px] leading-[1.6]">
          <div className="font-mono text-[12px] font-bold uppercase text-[#5a5a5a] mb-1">Semua masalah ditemukan</div>
          <ol className="m-0 pl-5 list-decimal">
            {ketemu.map((i) => (
              <li key={i}>
                <strong>{card.masalah[i].judul}</strong>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------------------------------------- susun_alur

export function SusunAlurCardComponent({ card, onSuccess }: Props<SusunAlurCard>) {
  const awal = useMemo(() => acakBukanUrut(card.langkah.length), [card]);
  const [urutan, setUrutan] = useState<number[]>(awal);
  const [diperiksa, setDiperiksa] = useState<number[] | null>(null);
  const [percobaan, setPercobaan] = useState(0);
  const [diseret, setDiseret] = useState<number | null>(null);
  const selesai = diperiksa !== null && diperiksa.length === 0;

  const geser = (dari: number, ke: number) => {
    if (selesai) return;
    setUrutan((u) => pindahkan(u, dari, ke));
    setDiperiksa(null);
  };

  const periksa = () => {
    const salah = posisiSalah(urutan);
    const ke = percobaan + 1;
    setPercobaan(ke);
    setDiperiksa(salah);
    if (salah.length === 0) onSuccess(ke === 1 ? 1 : 2);
  };

  return (
    <div className="flex flex-col gap-4" data-testid="susun-alur">
      <Pertanyaan teks={card.pertanyaan} />
      <p className="m-0 text-[14px] text-[#5a5a5a]">Pakai tombol panah, atau seret kotaknya (di komputer).</p>
      <ol className="m-0 p-0 list-none flex flex-col gap-2">
        {urutan.map((l, pos) => {
          const salah = diperiksa?.includes(pos);
          const warna = diperiksa === null ? 'bg-white' : salah ? 'bg-[#fbe3e3]' : 'bg-[#d8f3e3]';
          return (
            <li
              key={l}
              draggable={!selesai}
              onDragStart={() => setDiseret(pos)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (diseret !== null) geser(diseret, pos);
                setDiseret(null);
              }}
              data-testid="langkah-alur"
              className={`flex items-center gap-2 p-2.5 rounded-xl border-2 border-[var(--color-text-main)] shadow-[2px_2px_0_var(--color-text-main)] ${warna}`}
            >
              <GripVertical aria-hidden="true" className="w-4 h-4 shrink-0 text-[#8a8a8a] max-sm:hidden" />
              <span className="shrink-0 w-7 h-7 rounded-full border-2 border-[var(--color-text-main)] bg-[var(--color-bg-base)] font-bold text-[13px] flex items-center justify-center">
                {pos + 1}
              </span>
              <span className="flex-1 min-w-0 text-[15px] leading-[1.45] [overflow-wrap:anywhere]">
                <Teks teks={card.langkah[l]} />
              </span>
              <span className="flex gap-1 shrink-0">
                <button
                  type="button"
                  aria-label={`Naikkan: ${card.langkah[l]}`}
                  disabled={selesai || pos === 0}
                  onClick={() => geser(pos, pos - 1)}
                  className="w-10 h-10 rounded-lg border-2 border-[var(--color-text-main)] bg-white flex items-center justify-center disabled:opacity-30"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label={`Turunkan: ${card.langkah[l]}`}
                  disabled={selesai || pos === urutan.length - 1}
                  onClick={() => geser(pos, pos + 1)}
                  className="w-10 h-10 rounded-lg border-2 border-[var(--color-text-main)] bg-white flex items-center justify-center disabled:opacity-30"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
              </span>
            </li>
          );
        })}
      </ol>
      {!selesai && (
        <button type="button" onClick={periksa} className={TOMBOL_PERIKSA}>
          Periksa urutan
        </button>
      )}
      {diperiksa !== null && (
        <Kotak benar={selesai} judul={selesai ? 'Urutannya sudah benar' : `${diperiksa.length} langkah belum di tempat yang tepat (ditandai merah)`}>
          {selesai ? <Teks teks={card.penjelasan} /> : 'Pikirkan: apa yang harus terjadi lebih dulu supaya langkah berikutnya bisa dilakukan?'}
        </Kotak>
      )}
    </div>
  );
}

// ------------------------------------------------------------------------------------------- kelompokkan

export function KelompokkanCardComponent({ card, onSuccess }: Props<KelompokkanCard>) {
  const urutanTampil = useMemo(() => acakBukanUrut(card.item.length), [card]);
  const [penempatan, setPenempatan] = useState<(number | null)[]>(() => card.item.map(() => null));
  const [dipilih, setDipilih] = useState<number | null>(null);
  const [diperiksa, setDiperiksa] = useState<number[] | null>(null);
  const [percobaan, setPercobaan] = useState(0);
  const selesai = diperiksa !== null && diperiksa.length === 0;
  const belumDitaruh = urutanTampil.filter((i) => penempatan[i] === null);

  const taruh = (item: number, kelompok: number | null) => {
    if (selesai) return;
    setPenempatan((p) => p.map((v, i) => (i === item ? kelompok : v)));
    setDipilih(null);
    setDiperiksa(null);
  };

  const periksa = () => {
    const salah = itemSalah(penempatan, card.item.map((x) => x.kelompok));
    const ke = percobaan + 1;
    setPercobaan(ke);
    setDiperiksa(salah);
    if (salah.length === 0) onSuccess(ke === 1 ? 1 : 2);
  };

  const catatan = (i: number) => {
    const salah = diperiksa?.includes(i) && penempatan[i] !== null;
    const aktif = dipilih === i;
    return (
      <button
        key={i}
        type="button"
        draggable={!selesai}
        onDragStart={(e) => e.dataTransfer.setData('text/plain', String(i))}
        disabled={selesai}
        onClick={() => setDipilih(aktif ? null : i)}
        aria-pressed={aktif}
        data-testid="catatan"
        className={`text-left px-3 py-2 rounded-lg border-2 border-[var(--color-text-main)] text-[14px] leading-[1.4] [overflow-wrap:anywhere] disabled:cursor-default ${
          aktif ? 'bg-[var(--color-primary)] shadow-[2px_2px_0_var(--color-text-main)]' : salah ? 'bg-[#fbe3e3]' : selesai ? 'bg-[#d8f3e3]' : 'bg-[#fff7d6]'
        }`}
      >
        <Teks teks={card.item[i].teks} />
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-4" data-testid="kelompokkan">
      <Pertanyaan teks={card.pertanyaan} />
      <p className="m-0 text-[14px] text-[#5a5a5a]">
        Ketuk satu catatan, lalu ketuk kotak tujuannya. Di komputer, catatan juga bisa diseret.
      </p>
      {belumDitaruh.length > 0 && (
        <div className="flex flex-wrap gap-2 p-3 rounded-xl border-2 border-dashed border-[#8a8a8a]" aria-label="Catatan yang belum dikelompokkan">
          {belumDitaruh.map((i) => catatan(i))}
        </div>
      )}
      <div className={`grid gap-3 grid-cols-1 ${card.kelompok.length >= 3 ? 'md:grid-cols-3' : 'sm:grid-cols-2'}`}>
        {card.kelompok.map((k, g) => (
          <section
            key={g}
            aria-label={`Kelompok ${k}`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              const i = Number(e.dataTransfer.getData('text/plain'));
              if (!Number.isNaN(i)) taruh(i, g);
            }}
            className="flex flex-col gap-2 p-3 rounded-xl border-2 border-[var(--color-text-main)] bg-white min-h-[96px]"
          >
            <button
              type="button"
              disabled={selesai || dipilih === null}
              onClick={() => dipilih !== null && taruh(dipilih, g)}
              className="text-left font-space font-bold text-[15px] disabled:cursor-default"
            >
              {k}
              {dipilih !== null && !selesai && <span className="ml-2 font-sans text-[13px] font-medium underline">taruh di sini</span>}
            </button>
            {urutanTampil
              .filter((i) => penempatan[i] === g)
              .map((i) => (
                <div key={i} className="flex items-start gap-1">
                  <div className="flex-1 min-w-0">
                    {catatan(i)}
                  </div>
                  {!selesai && (
                    <button
                      type="button"
                      aria-label={`Keluarkan: ${card.item[i].teks}`}
                      onClick={() => taruh(i, null)}
                      className="shrink-0 w-8 h-8 rounded-lg border-2 border-[var(--color-text-main)] bg-white flex items-center justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
          </section>
        ))}
      </div>
      {!selesai && (
        <button type="button" onClick={periksa} disabled={belumDitaruh.length > 0} className={TOMBOL_PERIKSA}>
          {belumDitaruh.length > 0 ? `Taruh ${belumDitaruh.length} catatan lagi` : 'Periksa kelompok'}
        </button>
      )}
      {diperiksa !== null && (
        <Kotak benar={selesai} judul={selesai ? 'Semua catatan sudah di kelompok yang tepat' : `${diperiksa.length} catatan belum di kelompok yang tepat (ditandai merah)`}>
          {selesai ? <Teks teks={card.penjelasan} /> : 'Baca lagi nama setiap kelompok, lalu tanyakan: catatan ini sebenarnya membicarakan apa?'}
        </Kotak>
      )}
    </div>
  );
}

// ------------------------------------------------------------------------------------------- cek_kontras

export function CekKontrasCardComponent({ card, onSuccess }: Props<CekKontrasCard>) {
  const minimal = card.minimal ?? 4.5;
  const kunci = useMemo(() => pilihanLolos(card.pilihan, minimal), [card, minimal]);
  const [dipilih, setDipilih] = useState<number[]>([]);
  const [diperiksa, setDiperiksa] = useState(false);
  const [percobaan, setPercobaan] = useState(0);
  const benar = diperiksa && samaPersis(dipilih, kunci);

  const ubah = (i: number) => {
    if (benar) return;
    setDiperiksa(false);
    setDipilih((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i]));
  };

  const periksa = () => {
    const ke = percobaan + 1;
    setPercobaan(ke);
    setDiperiksa(true);
    if (samaPersis(dipilih, kunci)) onSuccess(ke === 1 ? 1 : 2);
  };

  return (
    <div className="flex flex-col gap-4" data-testid="cek-kontras">
      <Pertanyaan teks={card.pertanyaan} />
      <p className="m-0 text-[14px] text-[#5a5a5a]">Pilih semua yang menurutmu mudah dibaca, lalu periksa.</p>
      <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
        {card.pilihan.map((p, i) => {
          const aktif = dipilih.includes(i);
          const lolos = kunci.includes(i);
          return (
            <button
              key={i}
              type="button"
              aria-pressed={aktif}
              disabled={benar}
              onClick={() => ubah(i)}
              className={`flex flex-col gap-2 p-2 rounded-xl brutal-btn text-left disabled:cursor-default disabled:opacity-100 ${aktif ? 'bg-[var(--color-primary)]' : 'bg-white'}`}
            >
              <span className="rounded-lg px-4 py-5 text-[17px] font-medium border border-[#d9d2c3]" style={{ color: p.warnaTeks, background: p.warnaLatar }}>
                {p.teks}
              </span>
              <span className="text-[13px] font-mono px-1">
                {aktif ? 'Dipilih' : 'Ketuk untuk memilih'}
                {diperiksa && (
                  <>
                    {' · '}rasio {rasioKontras(p.warnaTeks, p.warnaLatar).toLocaleString('id-ID')}:1 {lolos ? '(lolos)' : '(kurang)'}
                  </>
                )}
              </span>
            </button>
          );
        })}
      </div>
      {!benar && (
        <button type="button" onClick={periksa} disabled={dipilih.length === 0} className={TOMBOL_PERIKSA}>
          Periksa pilihan
        </button>
      )}
      {diperiksa && (
        <Kotak benar={benar} judul={benar ? 'Pilihanmu tepat' : `Belum tepat. Yang lolos minimal ${minimal.toLocaleString('id-ID')}:1.`}>
          {benar ? <Teks teks={card.penjelasan} /> : 'Lihat angka rasio di bawah setiap contoh, lalu ubah pilihanmu.'}
        </Kotak>
      )}
    </div>
  );
}
