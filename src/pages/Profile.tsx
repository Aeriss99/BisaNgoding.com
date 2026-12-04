import React, { useState, useEffect } from 'react';
import { useProgress } from '../context/ProgressContext';
import { supabase } from '../lib/supabase';
import {
  Download,
  Upload,
  Trash2,
  Award,
  LogIn,
  LogOut,
  Unlock,
  RotateCcw,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useKonfirmasi } from '../components/ui/DialogKonfirmasi';
import { useKeluar } from '../components/layout/MenuAtas';
import { formatTanggalBuild } from '../lib/pembaruanAplikasi';
import { ringkasanProgres } from '../lib/progres';
import { isiKelas } from '../lib/resetKelas';
import { ringkasanKelas } from '../lib/kelas';

export default function Profile() {
  const { progress, importProgress, toggleUnlockAll, resetKelas, resetModul, syncStatus, streakHariIni } =
    useProgress();
  const [kelasTerbuka, setKelasTerbuka] = useState<string | null>(null);
  const { user, isAdmin, masukGoogle, isSupabaseConfigured } =
    useAuth();
  const [message, setMessage] = useState('');
  const [sedangKeluar, setSedangKeluar] = useState(false);
  const [sedangMasuk, setSedangMasuk] = useState(false);
  const konfirmasi = useKonfirmasi();
  const aksiKeluar = useKeluar();
  const [notifPengingat, setNotifPengingat] = useState(true);
  const [notifModul, setNotifModul] = useState(true);
  const [savingNotif, setSavingNotif] = useState(false);

  useEffect(() => {
    if (isSupabaseConfigured && user && supabase) {
      supabase.from("pengaturan_notifikasi").select("streak, modul_baru").eq("user_id", user.id).single().then(({ data }) => {
        if (data) {
          setNotifPengingat(data.streak);
          setNotifModul(data.modul_baru);
        }
      });
    }
  }, [isSupabaseConfigured, user]);

  const handleNotifChange = async (jenis: "streak" | "modul_baru", value: boolean) => {
    if (!isSupabaseConfigured || !user || !supabase) return;
    if (jenis === "streak") setNotifPengingat(value);
    if (jenis === "modul_baru") setNotifModul(value);
    setSavingNotif(true);
    const { error } = await supabase.from("pengaturan_notifikasi").update({ [jenis]: value }).eq("user_id", user.id);
    if (error) {
      tampilkanPesan("Gagal menyimpan pengaturan notifikasi");
      if (jenis === "streak") setNotifPengingat(!value);
      if (jenis === "modul_baru") setNotifModul(!value);
    } else {
      tampilkanPesan("Pengaturan notifikasi disimpan");
    }
    setSavingNotif(false);
  };

  const tampilkanPesan = (teks: string, ms = 3000) => {
    setMessage(teks);
    setTimeout(() => setMessage(''), ms);
  };

  const handleExport = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(progress, null, 2));
    const a = document.createElement('a');
    a.setAttribute('href', dataStr);
    a.setAttribute(
      'download',
      `bisangoding-progress-${new Date().toISOString().split('T')[0]}.json`
    );
    document.body.appendChild(a);
    a.click();
    a.remove();
    tampilkanPesan('Progres berhasil di-export!');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const setuju = await konfirmasi({
      judul: 'Impor progres?',
      pesan: 'Data dari file akan menimpa progresmu saat ini.',
      teksYa: 'IMPOR',
      teksBatal: 'BATAL',
      bahaya: true,
    });
    if (!setuju) {
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        const ok = importProgress(data);
        tampilkanPesan(
          ok
            ? 'Progres berhasil di-import!'
            : 'Import ditolak: data tidak valid atau sudah kedaluwarsa.',
          4000
        );
      } catch {
        tampilkanPesan('Gagal membaca file JSON!', 4000);
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  // Kelas yang sudah dimulai: ada materi selesai atau nilai quiz di salah satu modulnya.
  const kelasDimulai = ringkasanProgres(progress).kelas.filter((k) => {
    if (k.totalSelesai > 0) return true;
    const { modul } = isiKelas(k.course.id);
    return Object.keys(progress.quizScores || {}).some((id) => modul.has(id));
  });

  const handleResetKelas = async (courseId: string, nama: string) => {
    const setuju = await konfirmasi({
      judul: `Reset ${nama}?`,
      pesan: `Materi, nilai quiz, dan cek pemahaman di ${nama} akan dihapus, jadi kelas ini mulai dari awal. XP, streak, sertifikat, dan kelas lain tetap. Tindakan ini tidak bisa dibatalkan.`,
      teksYa: 'RESET KELAS',
      teksBatal: 'BATAL',
      bahaya: true,
    });
    if (!setuju) return;
    resetKelas(courseId);
    tampilkanPesan(`Progres ${nama} berhasil direset!`);
  };

  const handleResetModul = async (moduleId: string, nama: string) => {
    const setuju = await konfirmasi({
      judul: `Reset ${nama}?`,
      pesan: `Materi, nilai quiz, dan cek pemahaman di ${nama} akan dihapus, jadi modul ini mulai dari awal. Modul lain tetap terbuka, dan XP, streak, serta sertifikat tidak berubah. Tindakan ini tidak bisa dibatalkan.`,
      teksYa: 'RESET MODUL',
      teksBatal: 'BATAL',
      bahaya: true,
    });
    if (!setuju) return;
    resetModul(moduleId);
    tampilkanPesan(`Progres ${nama} berhasil direset!`);
  };

  const handleReset = async () => {
    const setuju = await konfirmasi({
      judul: 'Hapus semua progres?',
      pesan: 'Semua materi, nilai quiz, XP, dan streak akan dihapus. Tindakan ini tidak bisa dibatalkan.',
      teksYa: 'HAPUS SEMUA',
      teksBatal: 'BATAL',
      bahaya: true,
    });
    if (!setuju) return;

    const today = new Date().toISOString().split('T')[0];
    importProgress({
      completedLessons: [],
      moduleStatus: {},
      quizScores: {},
      xp: 0,
      streak: 0,
      lastActiveDate: today,
      maxSeenDate: today,
      unlockAll: false,
    });
    tampilkanPesan('Progres berhasil direset!');
  };

  const handleMasuk = async () => {
    setSedangMasuk(true);
    try {
      await masukGoogle();
    } catch (e) {
      tampilkanPesan('Gagal masuk. Silakan coba lagi.');
      setSedangMasuk(false);
    }
  };

  const handleKeluar = async () => {
    setSedangKeluar(true);
    try {
      await aksiKeluar();
    } finally {
      setSedangKeluar(false);
    }
  };

  return (
    <div className="space-y-6 max-w-lg mx-auto px-4 md:px-6 py-6">
      <header>
        <h1 className="text-2xl font-bold mb-2">Profil & Pengaturan</h1>
        <p className="text-gray-600">Kelola progres belajar Anda.</p>
      </header>

      {message && (
        <div className="p-3 bg-blue-100 text-blue-800 rounded-lg text-sm text-center">
          {message}
        </div>
      )}

      {isSupabaseConfigured && (
        <section className="bg-white rounded-xl border p-4 shadow-sm space-y-4 brutal-card">
          <h2 className="font-bold border-b pb-2">Akun</h2>
          {user ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <img
                  src={user.user_metadata?.avatar_url || ''}
                  alt="Avatar"
                  className="w-12 h-12 rounded-full brutal-border"
                />
                <div>
                  <div className="font-bold text-lg">
                    {user.user_metadata?.full_name || user.email}
                  </div>
                  <div className="text-gray-500 text-sm">{user.email}</div>
                  <div className="text-xs font-medium text-[var(--color-primary)] mt-1">
                    {syncStatus}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-gray-600">
                Masuk untuk menyinkronkan progres di semua perangkat secara
                otomatis.
              </p>
              <button
                onClick={handleMasuk}
                disabled={sedangMasuk}
                className="w-full flex items-center justify-center gap-2 brutal-btn !bg-[var(--color-primary)] !text-white !p-3 disabled:opacity-75 disabled:cursor-wait"
              >
                {sedangMasuk ? 'Membuka Google...' : (
                  <>
                    <LogIn className="w-5 h-5" /> Masuk dengan Google
                  </>
                )}
              </button>
            </div>
          )}
        </section>
      )}

      <section className="bg-white rounded-xl border p-4 shadow-sm space-y-4">
        <h2 className="font-bold flex items-center gap-2 border-b pb-2">
          <Award className="text-yellow-500" /> Statistik
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-50 p-4 rounded-lg text-center">
            <div className="text-sm text-gray-500">Total XP</div>
            <div className="text-2xl font-bold text-blue-600">
              {progress.xp}
            </div>
          </div>
          <div className="bg-gray-50 p-4 rounded-lg text-center">
            <div className="text-sm text-gray-500">Streak Harian</div>
            <div className="text-2xl font-bold text-orange-500">
              {streakHariIni} ⚡
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white rounded-xl border p-4 shadow-sm space-y-4">
      {isSupabaseConfigured && user && (
        <section className="bg-white rounded-xl border p-4 shadow-sm space-y-4">
          <h2 className="font-bold border-b pb-2">Notifikasi email</h2>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">Terhubung ke: <b>{user.email}</b></p>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-medium text-gray-700">Pengingat streak harian</span>
              <input type="checkbox" className="w-5 h-5 accent-[var(--color-primary)]" checked={notifPengingat} onChange={e => handleNotifChange("streak", e.target.checked)} disabled={savingNotif} />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-medium text-gray-700">Info modul baru</span>
              <input type="checkbox" className="w-5 h-5 accent-[var(--color-primary)]" checked={notifModul} onChange={e => handleNotifChange("modul_baru", e.target.checked)} disabled={savingNotif} />
            </label>
          </div>
        </section>
      )}

        <h2 className="font-bold border-b pb-2">Manajemen Progres</h2>
        <div className="space-y-3">
          {isAdmin && (
            <label className="w-full flex items-center justify-between bg-yellow-50 text-yellow-800 p-3 rounded-lg border border-yellow-200 cursor-pointer">
              <div className="flex items-center gap-2 font-medium">
                <Unlock className="w-5 h-5" /> Buka Semua Modul
              </div>
              <input
                type="checkbox"
                checked={progress.unlockAll}
                onChange={(e) => toggleUnlockAll(e.target.checked)}
                className="w-5 h-5 accent-[var(--color-primary)]"
              />
            </label>
          )}

          <button
            onClick={handleExport}
            className="w-full flex items-center justify-center gap-2 bg-blue-50 text-blue-700 py-3 rounded-lg hover:bg-blue-100 transition-colors font-medium"
          >
            <Download className="w-5 h-5" /> Export Progres (JSON)
          </button>

          <label className="w-full flex items-center justify-center gap-2 bg-green-50 text-green-700 py-3 rounded-lg hover:bg-green-100 transition-colors font-medium cursor-pointer">
            <Upload className="w-5 h-5" /> Import Progres
            <input
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleImport}
            />
          </label>

          <div className="mt-8 space-y-2" data-testid="reset-per-kelas">
            <h3 className="font-bold text-gray-800">Reset per kelas atau per modul</h3>
            <p className="text-sm text-gray-600">Mulai ulang satu kelas, atau buka "Per modul" untuk mengulang satu modul saja. XP, streak, sertifikat, dan kelas lain tidak berubah.</p>
            {kelasDimulai.length === 0 ? (
              <p className="text-sm text-gray-500">Belum ada kelas yang dimulai.</p>
            ) : (
              kelasDimulai.map((k) => {
                const nama = k.course.title.replace(/^Kelas /, '');
                const terbuka = kelasTerbuka === k.course.id;
                const modulDimulai = terbuka
                  ? (ringkasanKelas(k.course.id, progress)?.modul ?? []).filter((m) => m.jumlahSelesai > 0 || m.skorQuiz !== undefined)
                  : [];
                return (
                  <div key={k.course.id} className="rounded-lg border border-gray-200 bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 p-3">
                      <div className="min-w-0 flex-1 basis-40">
                        <div className="font-medium text-gray-800">{nama}</div>
                        <div className="text-xs text-gray-500">{k.totalSelesai} dari {k.totalMateri} materi · {k.persen}%</div>
                      </div>
                      <div className="shrink-0 flex items-center gap-2">
                        <button
                          onClick={() => setKelasTerbuka(terbuka ? null : k.course.id)}
                          className="flex items-center gap-1 text-sm font-medium text-gray-700 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg px-2.5 py-2"
                          aria-expanded={terbuka}
                          aria-label={`Reset per modul ${nama}`}
                        >
                          Per modul <ChevronDown className={`w-4 h-4 transition-transform ${terbuka ? 'rotate-180' : ''}`} />
                        </button>
                        <button
                          onClick={() => handleResetKelas(k.course.id, nama)}
                          className="flex items-center gap-1.5 text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg px-3 py-2"
                          aria-label={`Reset ${nama}`}
                        >
                          <RotateCcw className="w-4 h-4" /> Reset
                        </button>
                      </div>
                    </div>
                    {terbuka && (
                      <ul className="border-t border-gray-200 divide-y divide-gray-100" data-testid={`modul-${k.course.id}`}>
                        {modulDimulai.length === 0 ? (
                          <li className="p-3 text-sm text-gray-500">Belum ada modul yang dimulai.</li>
                        ) : (
                          modulDimulai.map((m) => {
                            const namaModul = `Modul ${m.nomor}: ${m.mod.title}`;
                            return (
                              <li key={m.mod.id} className="flex items-center justify-between gap-3 p-3 pl-4">
                                <div className="min-w-0">
                                  <div className="text-sm text-gray-800">{namaModul}</div>
                                  <div className="text-xs text-gray-500">
                                    {m.jumlahSelesai} dari {m.jumlahMateri} materi{m.skorQuiz !== undefined ? ` · quiz ${m.skorQuiz}` : ''}
                                  </div>
                                </div>
                                <button
                                  onClick={() => handleResetModul(m.mod.id, namaModul)}
                                  className="shrink-0 flex items-center gap-1.5 text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg px-3 py-1.5"
                                  aria-label={`Reset ${namaModul}`}
                                >
                                  <RotateCcw className="w-4 h-4" /> Reset
                                </button>
                              </li>
                            );
                          })
                        )}
                      </ul>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <button
            onClick={handleReset}
            className="w-full flex items-center justify-center gap-2 bg-red-50 text-red-700 py-3 rounded-lg hover:bg-red-100 transition-colors font-medium mt-8 border border-red-200"
          >
            <Trash2 className="w-5 h-5" /> Reset Semua Progres
          </button>
        </div>
      </section>

      {isSupabaseConfigured && user && (
        <button
          onClick={handleKeluar}
          disabled={sedangKeluar}
          className="w-full flex items-center justify-center gap-2 brutal-btn !bg-red-400 !text-white !p-3 mt-6 disabled:opacity-75 disabled:cursor-wait"
        >
          {sedangKeluar ? 'Menyimpan...' : (
            <>
              <LogOut className="w-5 h-5" /> Keluar
            </>
          )}
        </button>
      )}

      <p className="text-center text-xs text-gray-500 mt-8 font-mono">
        Versi aplikasi: {typeof __VERSI_APP__ !== 'undefined' ? __VERSI_APP__ : 'lokal'} · {formatTanggalBuild(typeof __WAKTU_BUILD__ !== 'undefined' ? __WAKTU_BUILD__ : new Date().toISOString())}
      </p>
    </div>
  );
}
