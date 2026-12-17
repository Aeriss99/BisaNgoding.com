#!/usr/bin/env python3
"""Membuat rekaman suara kelas English yang belum ada (bahasa Inggris dan bahasa Indonesia).

- Inggris  : public/audio/en/*.mp3, daftar di src/data/rekaman-en.json
- Indonesia: public/audio/id/*.mp3, daftar di src/data/rekaman-id.json (suara laki-laki id-ID-ArdiNeural)

Teks yang direkam sama persis dengan yang diputar aplikasi (src/lib/suara.ts: teksSuaraLatihan dan
teksSuaraIndonesia, termasuk arti kata baru untuk kartu kenalan). Kunci = kunciSuara(teks), nama file = 12 huruf pertama sha1(kunci).
Rekaman yang sudah ada tidak dibuat ulang. Format: MP3 24 kHz mono 48 kb/s, hening di awal dipotong
sampai tersisa 0,03 detik (sama dengan scripts/potong-hening-suara.py).

Butuh: python3, ffmpeg, dan paket edge-tts (pip install edge-tts). Butuh internet.
Pakai (dari folder repo):
  python3 scripts/buat-rekaman.py                      hanya laporan: berapa rekaman yang belum ada
  python3 scripts/buat-rekaman.py --tulis              membuat semua rekaman yang belum ada
  python3 scripts/buat-rekaman.py --tulis --batas 300  membuat paling banyak 300 rekaman sekali jalan
Setiap selesai, daftar JSON diperbarui dari file MP3 yang ada, jadi kalau terhenti cukup dijalankan lagi.
"""
import asyncio, glob, hashlib, json, os, re, subprocess, sys, tempfile

SUARA = {'en': 'en-US-AvaNeural', 'id': 'id-ID-ArdiNeural'}
FOLDER = {'en': 'public/audio/en', 'id': 'public/audio/id'}
DAFTAR = {'en': 'src/data/rekaman-en.json', 'id': 'src/data/rekaman-id.json'}
# Kata tunggal yang sengaja tidak direkam (sama dengan SENGAJA_TANPA_REKAMAN di src/test/suara-english.test.ts).
SENGAJA_TANPA_REKAMAN = {"'s", 'at', 'bought', 'he', 'her', 'the'}
SISA_HENING = 0.03
SEKALIGUS = 4


def kunci_suara(teks):
    t = teks.lower().replace('\u2018', "'").replace('\u2019', "'")
    t = re.sub(r"[^a-z0-9' -]+", ' ', t)
    return re.sub(r'\s+', ' ', t).strip()


def nama_file(kunci):
    return hashlib.sha1(kunci.encode('utf-8')).hexdigest()[:12]


def teks_diucapkan(teks, bahasa):
    """Yang dibacakan: keterangan dalam kurung dibuang, garis miring jadi 'atau'."""
    if bahasa == 'id':
        teks = re.sub(r'\s*\([^)]*\)', '', teks)
        teks = teks.replace(' / ', ' atau ')
    return teks.strip()


def kumpulkan():
    hasil = {'en': {}, 'id': {}}
    for f in sorted(glob.glob('content/english/*/lesson-*.json')):
        d = json.load(open(f, encoding='utf-8'))
        if d.get('mode') != 'latihan':
            continue
        en, idn = [], []
        for c in d['cards']:
            t = c['type']
            if t == 'listen_tiles':
                en.append(c['text'])
            elif t == 'translate_tiles':
                if c['direction'] == 'en-id':
                    en.append(c['prompt'])
                else:
                    en.append(' '.join(c['answers'][0])); idn.append(c['prompt'])
            elif t == 'type_translation':
                if c['direction'] == 'en-id':
                    en.append(c['prompt'])
                else:
                    en.append(c['answers'][0]); idn.append(c['prompt'])
            elif t == 'match_pairs':
                en += [p['en'] for p in c['pairs']]
                idn += [p['id'] for p in c['pairs']]
        en += [nw['word'] for nw in d.get('newWords', [])]
        idn += [nw['meaning'] for nw in d.get('newWords', [])]
        for bahasa, daftar in (('en', en), ('id', idn)):
            for teks in daftar:
                k = kunci_suara(teks)
                if k and not (bahasa == 'en' and k in SENGAJA_TANPA_REKAMAN):
                    hasil[bahasa].setdefault(k, teks)
    return hasil


def hening_awal(f):
    o = subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af', 'silencedetect=noise=-45dB:d=0.05', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    mulai = re.findall(r'silence_start: (-?[\d.e-]+)', o)
    akhir = re.findall(r'silence_end: ([\d.]+)', o)
    if mulai and akhir and abs(float(mulai[0])) < 0.01:
        return float(akhir[0])
    return 0.0


def rapikan_mp3(asal, tujuan):
    potong = max(0.0, hening_awal(asal) - SISA_HENING)
    r = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-ss', f'{potong:.3f}', '-i', asal,
                        '-map_metadata', '-1', '-ac', '1', '-ar', '24000', '-b:a', '48k', '-c:a', 'libmp3lame', tujuan])
    if r.returncode != 0 or os.path.getsize(tujuan) < 500:
        raise RuntimeError('ffmpeg gagal')


async def rekam(teks, bahasa, tujuan):
    import edge_tts
    fd, mentah = tempfile.mkstemp(suffix='.mp3'); os.close(fd)
    try:
        for coba in range(3):
            try:
                await edge_tts.Communicate(teks_diucapkan(teks, bahasa), SUARA[bahasa]).save(mentah)
                if os.path.getsize(mentah) > 500:
                    break
            except Exception:
                if coba == 2:
                    raise
                await asyncio.sleep(2 * (coba + 1))
        rapikan_mp3(mentah, tujuan)
    finally:
        if os.path.exists(mentah):
            os.remove(mentah)


async def tulis(belum):
    batas = asyncio.Semaphore(SEKALIGUS)
    gagal = []
    selesai = 0

    async def satu(bahasa, kunci, teks):
        nonlocal selesai
        async with batas:
            try:
                await rekam(teks, bahasa, os.path.join(FOLDER[bahasa], nama_file(kunci) + '.mp3'))
                selesai += 1
                if selesai % 50 == 0:
                    print(f'  {selesai} rekaman selesai...', flush=True)
                return bahasa, kunci, True
            except Exception as e:
                gagal.append(f'{bahasa} "{teks}": {e}')
                return bahasa, kunci, False

    hasil = await asyncio.gather(*(satu(b, k, t) for b, isi in belum.items() for k, t in isi.items()))
    return [(b, k) for b, k, ok in hasil if ok], gagal


def main():
    if not os.path.isdir('content/english'):
        raise SystemExit('BERHENTI: jalankan dari folder repo BisaNgoding.com')
    teks = kumpulkan()
    daftar = {b: json.load(open(DAFTAR[b], encoding='utf-8')) for b in DAFTAR}
    ada = lambda b, k: os.path.exists(os.path.join(FOLDER[b], nama_file(k) + '.mp3'))
    belum = {b: {k: t for k, t in teks[b].items() if not ada(b, k)} for b in teks}
    for b in ('en', 'id'):
        print(f'{b}: {len(teks[b])} teks, {len(belum[b])} belum punya rekaman (suara {SUARA[b]})')
    if '--tulis' not in sys.argv:
        return
    import edge_tts  # noqa: F401  (berhenti di sini kalau paketnya belum ada)
    for b in FOLDER:
        os.makedirs(FOLDER[b], exist_ok=True)
    if '--batas' in sys.argv:
        sisa = int(sys.argv[sys.argv.index('--batas') + 1])
        for b in ('en', 'id'):
            belum[b] = dict(list(belum[b].items())[:sisa])
            sisa -= len(belum[b])
    jadi, gagal = asyncio.run(tulis(belum))
    for b in DAFTAR:
        daftar[b].update({k: nama_file(k) for k in teks[b] if ada(b, k)})
        with open(DAFTAR[b], 'w', encoding='utf-8') as f:
            f.write(json.dumps(daftar[b], indent=0, ensure_ascii=False, sort_keys=True) + '\n')
    sisa_total = sum(1 for b in teks for k in teks[b] if not ada(b, k))
    print(f'Dibuat: {len(jadi)} rekaman. Gagal: {len(gagal)}. Belum: {sisa_total}.')
    for g in gagal[:20]:
        print('  GAGAL', g)
    if gagal:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
