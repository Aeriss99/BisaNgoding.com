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
  Languages,
  Check,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useKonfirmasi } from '../components/ui/DialogKonfirmasi';
import { useKeluar } from '../components/layout/MenuAtas';
import { formatTanggalBuild } from '../lib/pembaruanAplikasi';
import { ringkasanProgres } from '../lib/progres';
import { isiKelas } from '../lib/resetKelas';
import { ringkasanKelas } from '../lib/kelas';
import { t, currentLanguage, setLanguage } from '../i18n';
import { courseName } from '../lib/courseName';

const PILIHAN_BAHASA = [
  { kode: 'en', nama: 'English', keterangan: 'Bahasa Inggris' },
  { kode: 'id', nama: 'Bahasa Indonesia', keterangan: 'Indonesian' },
] as const;

/** Progress sync status from ProgressContext (Indonesian) shown in the chosen language. */
const KUNCI_SINKRON: Record<string, string> = {
  Tersimpan: 'sync.saved',
  'Menyimpan...': 'sync.saving',
  'Offline, tersimpan di perangkat ini': 'sync.offline',
  'Mode lokal: progres tidak disimpan ke akun': 'sync.local',
};
function teksSinkron(status: string): string {
  return KUNCI_SINKRON[status] ? t(KUNCI_SINKRON[status]) : status;
}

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
      tampilkanPesan(t('profile.notifLoadFail'));
      if (jenis === "streak") setNotifPengingat(!value);
      if (jenis === "modul_baru") setNotifModul(!value);
    } else {
      tampilkanPesan(t('profile.notifSaved'));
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
    tampilkanPesan(t('profile.exported'));
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const setuju = await konfirmasi({
      judul: t('profile.importTitle'),
      pesan: t('profile.importBody'),
      teksYa: t('profile.importYes'),
      teksBatal: t('common.cancelCaps'),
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
            ? t('profile.imported')
            : t('profile.importRejected'),
          4000
        );
      } catch {
        tampilkanPesan(t('profile.importReadFail'), 4000);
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
      judul: t('profile.resetTitle', { name: nama }),
      pesan: t('profile.resetClassBody', { name: nama }),
      teksYa: t('profile.resetClassYes'),
      teksBatal: t('common.cancelCaps'),
      bahaya: true,
    });
    if (!setuju) return;
    resetKelas(courseId);
    tampilkanPesan(t('profile.resetDone', { name: nama }));
  };

  const handleResetModul = async (moduleId: string, nama: string) => {
    const setuju = await konfirmasi({
      judul: t('profile.resetTitle', { name: nama }),
      pesan: t('profile.resetModuleBody', { name: nama }),
      teksYa: t('profile.resetModuleYes'),
      teksBatal: t('common.cancelCaps'),
      bahaya: true,
    });
    if (!setuju) return;
    resetModul(moduleId);
    tampilkanPesan(t('profile.resetDone', { name: nama }));
  };

  const handleReset = async () => {
    const setuju = await konfirmasi({
      judul: t('profile.resetAllTitle'),
      pesan: t('profile.resetAllBody'),
      teksYa: t('profile.resetAllYes'),
      teksBatal: t('common.cancelCaps'),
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
    tampilkanPesan(t('profile.resetAllDone'));
  };

  const handleMasuk = async () => {
    setSedangMasuk(true);
    try {
      await masukGoogle();
    } catch (e) {
      tampilkanPesan(t('profile.signInFail'));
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
        <h1 className="font-space text-[32px] leading-9 font-bold mb-1.5">{t('profile.title')}</h1>
        <p className="text-[#3d3d3d]">{t('profile.subtitle')}</p>
      </header>

      {message && (
        <div className="p-3 bg-blue-100 text-blue-800 rounded-lg text-sm text-center">
          {message}
        </div>
      )}

      {isSupabaseConfigured && (
        <section className="bg-white rounded-xl border-[3px] border-[var(--color-text-main)] shadow-[4px_4px_0_var(--color-text-main)] p-5 space-y-4">
          <h2 className="font-space text-[18px] font-bold flex items-center gap-2 pb-2 border-b-2 border-[var(--color-text-main)]">{t('profile.account')}</h2>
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
                  <div className="text-xs font-semibold text-[var(--color-success)] mt-1">
                    {teksSinkron(syncStatus)}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-gray-600">
                {t('profile.signInHint')}
              </p>
              <button
                onClick={handleMasuk}
                disabled={sedangMasuk}
                className="w-full flex items-center justify-center gap-2 brutal-btn !bg-[var(--color-primary)] !text-white !p-3 disabled:opacity-75 disabled:cursor-wait"
              >
                {sedangMasuk ? t('profile.openingGoogle') : (
                  <>
                    <LogIn className="w-5 h-5" /> {t('profile.signInGoogle')}
                  </>
                )}
              </button>
            </div>
          )}
        </section>
      )}

      <section className="bg-white rounded-xl border-[3px] border-[var(--color-text-main)] shadow-[4px_4px_0_var(--color-text-main)] p-5 space-y-4">
        <h2 className="font-space text-[18px] font-bold flex items-center gap-2 pb-2 border-b-2 border-[var(--color-text-main)]">
          <Award className="w-5 h-5" /> {t('profile.stats')}
        </h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-[var(--color-primary-light)] border-2 border-[var(--color-text-main)] p-4 rounded-lg text-center">
            <div className="text-sm text-[#3d3d3d]">{t('profile.totalXp')}</div>
            <div className="font-space text-2xl font-bold">
              {progress.xp}
            </div>
          </div>
          <div className="bg-[var(--color-streak-bg)] border-2 border-[var(--color-text-main)] p-4 rounded-lg text-center">
            <div className="text-sm text-[#3d3d3d]">{t('profile.dailyStreak')}</div>
            <div className="font-space text-2xl font-bold text-[var(--color-streak)]">
              {streakHariIni}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white rounded-xl border-[3px] border-[var(--color-text-main)] shadow-[4px_4px_0_var(--color-text-main)] p-5 space-y-4" data-testid="pilih-bahasa">
        <h2 className="font-space text-[18px] font-bold flex items-center gap-2 pb-2 border-b-2 border-[var(--color-text-main)]">
          <Languages className="w-5 h-5" /> Language · Bahasa
        </h2>
        <p className="text-sm text-[#3d3d3d]">{t('profile.languageHint')}</p>
        <div className="flex flex-col gap-3" role="radiogroup" aria-label="Language · Bahasa">
          {PILIHAN_BAHASA.map((b) => {
            const dipilih = currentLanguage() === b.kode;
            return (
              <button
                key={b.kode}
                type="button"
                role="radio"
                aria-checked={dipilih}
                aria-label={b.nama}
                onClick={() => { if (!dipilih) setLanguage(b.kode); }}
                className={`w-full flex items-center gap-3 p-3.5 rounded-lg border-[3px] border-[var(--color-text-main)] text-left ${dipilih ? 'bg-[var(--color-primary-light)] shadow-[3px_3px_0_var(--color-text-main)]' : 'bg-white hover:bg-[var(--color-bg-base)]'}`}
              >
                <span className={`w-6 h-6 shrink-0 rounded-full border-[3px] border-[var(--color-text-main)] flex items-center justify-center ${dipilih ? 'bg-[var(--color-text-main)]' : 'bg-white'}`}>
                  {dipilih && <Check className="w-3.5 h-3.5 text-white" strokeWidth={4} />}
                </span>
                <span className="flex flex-col min-w-0">
                  <span className="font-space font-bold text-[16px]">{b.nama}</span>
                  <span className="text-[13px] text-[#5a5a5a]">{b.keterangan}</span>
                </span>
                {dipilih && (
                  <span className="ml-auto shrink-0 px-2 py-0.5 rounded-md bg-[var(--color-text-main)] text-white font-mono text-[11px] font-bold">
                    {t('profile.languageInUse')}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {isSupabaseConfigured && user && (
        <section className="bg-white rounded-xl border-[3px] border-[var(--color-text-main)] shadow-[4px_4px_0_var(--color-text-main)] p-5 space-y-4">
          <h2 className="font-space text-[18px] font-bold flex items-center gap-2 pb-2 border-b-2 border-[var(--color-text-main)]">{t('profile.emailNotif')}</h2>
          <div className="space-y-4">
            <p className="text-sm text-[#3d3d3d]">{t('profile.connectedTo')} <b>{user.email}</b></p>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-medium">{t('profile.streakReminder')}</span>
              <input type="checkbox" className="w-5 h-5 accent-[var(--color-primary)]" checked={notifPengingat} onChange={e => handleNotifChange("streak", e.target.checked)} disabled={savingNotif} />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="font-medium">{t('profile.newModuleInfo')}</span>
              <input type="checkbox" className="w-5 h-5 accent-[var(--color-primary)]" checked={notifModul} onChange={e => handleNotifChange("modul_baru", e.target.checked)} disabled={savingNotif} />
            </label>
          </div>
        </section>
      )}

      <section className="bg-white rounded-xl border-[3px] border-[var(--color-text-main)] shadow-[4px_4px_0_var(--color-text-main)] p-5 space-y-4">
        <h2 className="font-space text-[18px] font-bold flex items-center gap-2 pb-2 border-b-2 border-[var(--color-text-main)]">{t('profile.progressMgmt')}</h2>
        <div className="space-y-3">
          {isAdmin && (
            <label className="w-full flex items-center justify-between bg-yellow-50 text-yellow-800 p-3 rounded-lg border border-yellow-200 cursor-pointer">
              <div className="flex items-center gap-2 font-medium">
                <Unlock className="w-5 h-5" /> {t('profile.unlockAll')}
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
            <Download className="w-5 h-5" /> {t('profile.export')}
          </button>

          <label className="w-full flex items-center justify-center gap-2 bg-green-50 text-green-700 py-3 rounded-lg hover:bg-green-100 transition-colors font-medium cursor-pointer">
            <Upload className="w-5 h-5" /> {t('profile.import')}
            <input
              type="file"
              accept=".json"
              className="hidden"
              onChange={handleImport}
            />
          </label>

          <div className="mt-8 space-y-2" data-testid="reset-per-kelas">
            <h3 className="font-bold text-gray-800">{t('profile.resetPerTitle')}</h3>
            <p className="text-sm text-gray-600">{t('profile.resetPerHint')}</p>
            {kelasDimulai.length === 0 ? (
              <p className="text-sm text-gray-500">{t('profile.noClassStarted')}</p>
            ) : (
              kelasDimulai.map((k) => {
                const nama = courseName(k.course);
                const terbuka = kelasTerbuka === k.course.id;
                const modulDimulai = terbuka
                  ? (ringkasanKelas(k.course.id, progress)?.modul ?? []).filter((m) => m.jumlahSelesai > 0 || m.skorQuiz !== undefined)
                  : [];
                return (
                  <div key={k.course.id} className="rounded-lg border border-gray-200 bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 p-3">
                      <div className="min-w-0 flex-1 basis-40">
                        <div className="font-medium text-gray-800">{nama}</div>
                        <div className="text-xs text-gray-500">{t('profile.lessonsOf', { done: k.totalSelesai, total: k.totalMateri })} · {k.persen}%</div>
                      </div>
                      <div className="shrink-0 flex items-center gap-2">
                        <button
                          onClick={() => setKelasTerbuka(terbuka ? null : k.course.id)}
                          className="flex items-center gap-1 text-sm font-medium text-gray-700 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg px-2.5 py-2"
                          aria-expanded={terbuka}
                          aria-label={t('profile.perModuleLabel', { name: nama })}
                        >
                          {t('profile.perModule')} <ChevronDown className={`w-4 h-4 transition-transform ${terbuka ? 'rotate-180' : ''}`} />
                        </button>
                        <button
                          onClick={() => handleResetKelas(k.course.id, nama)}
                          className="flex items-center gap-1.5 text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg px-3 py-2"
                          aria-label={t('profile.resetLabel', { name: nama })}
                        >
                          <RotateCcw className="w-4 h-4" /> {t('profile.reset')}
                        </button>
                      </div>
                    </div>
                    {terbuka && (
                      <ul className="border-t border-gray-200 divide-y divide-gray-100" data-testid={`modul-${k.course.id}`}>
                        {modulDimulai.length === 0 ? (
                          <li className="p-3 text-sm text-gray-500">{t('profile.noModuleStarted')}</li>
                        ) : (
                          modulDimulai.map((m) => {
                            const namaModul = t('common.moduleN', { n: m.nomor, title: m.mod.title });
                            return (
                              <li key={m.mod.id} className="flex items-center justify-between gap-3 p-3 pl-4">
                                <div className="min-w-0">
                                  <div className="text-sm text-gray-800">{namaModul}</div>
                                  <div className="text-xs text-gray-500">
                                    {t('profile.lessonsOf', { done: m.jumlahSelesai, total: m.jumlahMateri })}{m.skorQuiz !== undefined ? t('profile.quizScore', { score: m.skorQuiz }) : ''}
                                  </div>
                                </div>
                                <button
                                  onClick={() => handleResetModul(m.mod.id, namaModul)}
                                  className="shrink-0 flex items-center gap-1.5 text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg px-3 py-1.5"
                                  aria-label={t('profile.resetLabel', { name: namaModul })}
                                >
                                  <RotateCcw className="w-4 h-4" /> {t('profile.reset')}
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
            <Trash2 className="w-5 h-5" /> {t('profile.resetAll')}
          </button>
        </div>
      </section>

      {isSupabaseConfigured && user && (
        <button
          onClick={handleKeluar}
          disabled={sedangKeluar}
          className="w-full flex items-center justify-center gap-2 brutal-btn !bg-red-400 !text-white !p-3 mt-6 disabled:opacity-75 disabled:cursor-wait"
        >
          {sedangKeluar ? t('profile.saving') : (
            <>
              <LogOut className="w-5 h-5" /> {t('menu.logout')}
            </>
          )}
        </button>
      )}

      <p className="text-center text-xs text-gray-500 mt-8 font-mono">
        {t('profile.appVersion')} {typeof __VERSI_APP__ !== 'undefined' ? __VERSI_APP__ : t('profile.local')} · {formatTanggalBuild(typeof __WAKTU_BUILD__ !== 'undefined' ? __WAKTU_BUILD__ : new Date().toISOString())}
      </p>
    </div>
  );
}
