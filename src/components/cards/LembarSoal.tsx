import { kolomKeHuruf, uraiAlamat } from '../../lib/excel';

const BARIS_SEL = /^([A-Za-z]{1,3}\d{1,4}):\s?(.*)$/;

/** Isi soal Excel berbentuk "A1: 12001\nB1: =ROUNDUP(A1;-3)" (setiap baris = satu sel). */
export function uraiLembarSoal(kode: string): Map<string, string> | null {
  const baris = kode.split('\n').filter((b) => b.trim());
  if (!baris.length) return null;
  const sel = new Map<string, string>();
  for (const b of baris) {
    const m = BARIS_SEL.exec(b.trim());
    if (!m || !uraiAlamat(m[1].toUpperCase())) return null;
    sel.set(m[1].toUpperCase(), m[2]);
  }
  return sel;
}

/** Soal Excel ditampilkan sebagai potongan lembar kerja (kepala kolom A, B dan nomor baris), bukan editor kode. */
export function LembarSoal({ kode }: { kode: string }) {
  const sel = uraiLembarSoal(kode);
  if (!sel) return null;
  const alamat = [...sel.keys()].map((a) => uraiAlamat(a)!);
  const kolomMin = Math.min(...alamat.map((a) => a.kolom));
  const kolomMaks = Math.max(...alamat.map((a) => a.kolom));
  const barisMin = Math.min(...alamat.map((a) => a.baris));
  const barisMaks = Math.max(...alamat.map((a) => a.baris));
  const kolom = Array.from({ length: kolomMaks - kolomMin + 1 }, (_, i) => kolomKeHuruf(kolomMin + i));
  const baris = Array.from({ length: barisMaks - barisMin + 1 }, (_, i) => barisMin + i);

  return (
    <div className="overflow-x-auto rounded-xl border-2 border-[var(--color-text-main)] bg-white" data-testid="lembar-soal">
      <table className="border-collapse font-mono text-[13px]">
        <thead>
          <tr>
            <th className="w-10 min-w-10 border border-gray-300 bg-[#f3f6f4]" aria-label="nomor baris" />
            {kolom.map((k) => (
              <th key={k} className="min-w-16 border border-gray-300 bg-[#f3f6f4] px-3 py-1 text-center font-bold text-gray-600">
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {baris.map((b) => (
            <tr key={b}>
              <th className="border border-gray-300 bg-[#f3f6f4] px-2 py-1 text-center font-bold text-gray-600">{b}</th>
              {kolom.map((k) => {
                const isi = sel.get(`${k}${b}`) ?? '';
                const angka = isi !== '' && !isi.startsWith('=') && /^-?[\d.,]+%?$/.test(isi);
                return (
                  <td key={k} className={`whitespace-nowrap border border-gray-300 px-3 py-1.5 ${angka ? 'text-right' : 'text-left'}`}>
                    {isi}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
