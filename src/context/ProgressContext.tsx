import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from 'react';
import type { UserProgress } from '../types/schema';
import { toISODate } from '../lib/resetLogic';
import { resetSatuKelas, resetSatuModul } from '../lib/resetKelas';
import { useAuth } from './AuthContext';
import { progresSetelahMateri, streakTampil, tanggalLokal } from '../lib/streak';
import {
  getLocalProgress,
  saveLocalProgress,
  mergeProgress,
  fetchCloudProgress,
  saveCloudProgress,
  getCurrentUserId,
  setCurrentUserId,
  getStorageKey,
  catatRiwayatStreak,
  samaIsi,
} from '../lib/cloudProgress';
import { apakahModeLokal } from '../lib/modeLokal';
import { catatSalah, catatBenar, catatSalahLatihan } from '../lib/latihanUlang';
import { gabungSkorQuiz } from '../lib/quizLogic';

export { samaIsi };

export interface ProgressContextType {
  progress: UserProgress;
  markLessonCompleted: (lessonId: string) => void;
  markCheckPassed: (lessonId: string) => void;
  importProgress: (data: any) => boolean;
  toggleUnlockAll: (enabled: boolean) => void;
  /** Hapus progres satu kelas saja (materi, quiz, cek pemahaman). */
  resetKelas: (courseId: string) => void;
  resetModul: (moduleId: string) => void;
  addXP: (amount: number) => void;
  saveQuizScore: (moduleId: string, score: number, passed: boolean) => void;
  catatJawabanSalah: (kunci: string, jenis: 'cek' | 'quiz', sumber: string) => void;
  catatJawabanLatihan: (kunci: string, benar: boolean) => void;
  touchActivity: () => void;
  /** Streak untuk ditampilkan: 0 kalau sudah lebih dari sehari tidak menyelesaikan materi (atau di mode lokal). */
  streakHariIni: number;
  flushKeCloud: () => Promise<boolean>;
  syncStatus:
    | 'Tersimpan'
    | 'Menyimpan...'
    | 'Offline, tersimpan di perangkat ini'
    | 'Mode lokal: progres tidak disimpan ke akun';
}

const ProgressContext = createContext<ProgressContextType | null>(null);

export function makeDefaultProgress(): UserProgress {
  const today = new Date().toISOString().split('T')[0];
  return {
    completedLessons: [],
    passedChecks: [],
    moduleStatus: { dasar: 'unlocked' },
    quizScores: {},
    xp: 0,
    streak: 0,
    lastActiveDate: today,
    maxSeenDate: today,
    version: 1,
    unlockAll:
      import.meta.env.DEV && import.meta.env.VITE_UNLOCK_ALL === 'true',
  };
}

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const [syncStatus, setSyncStatus] = useState<
    | 'Tersimpan'
    | 'Menyimpan...'
    | 'Offline, tersimpan di perangkat ini'
    | 'Mode lokal: progres tidak disimpan ke akun'
  >(
    apakahModeLokal()
      ? 'Mode lokal: progres tidak disimpan ke akun'
      : 'Offline, tersimpan di perangkat ini'
  );

  const [progress, setProgress] = useState<UserProgress>(() => {
    try {
      const currentUserId = getCurrentUserId();
      const data = getLocalProgress(currentUserId);
      if (data) {
        if (import.meta.env.DEV && import.meta.env.VITE_UNLOCK_ALL === 'true') {
          data.unlockAll = true;
        }
        if (!data.quizScores) data.quizScores = {};
        if (!data.passedChecks) data.passedChecks = [];
        if (!data.lastActiveDate)
          data.lastActiveDate = toISODate(new Date());
        if (!data.maxSeenDate) data.maxSeenDate = data.lastActiveDate;

        saveLocalProgress(data, currentUserId);
        return data;
      }
    } catch (e) {}
    return makeDefaultProgress();
  });

  const progressRef = useRef(progress);
  progressRef.current = progress;
  const timerRef = useRef<any>(null);
  const retryIntervalRef = useRef<any>(null);
  const initializedRef = useRef(false);
  const terakhirDisimpanRef = useRef<string | null>(null);

  const initSync = async () => {
    if (apakahModeLokal()) {
      setSyncStatus('Mode lokal: progres tidak disimpan ke akun');
      return;
    }
    if (!user) return;
    setSyncStatus('Menyimpan...');

    const cloudFetch = await fetchCloudProgress(user.id);
    const localProgress = getLocalProgress(user.id) || makeDefaultProgress();

    if (!cloudFetch.ok) {
      setSyncStatus('Offline, tersimpan di perangkat ini');
      return;
    }

    let newProgress = localProgress;
    if (cloudFetch.data) {
      newProgress = mergeProgress(localProgress, cloudFetch.data);
    }

    setCurrentUserId(user.id);
    if (!samaIsi(newProgress, progressRef.current)) {
      setProgress(newProgress);
      saveLocalProgress(newProgress, user.id);
    }

    try {
      const streakSebelum = newProgress.streak;
      const tanggalSebelum = newProgress.streakDate;
      const saved = await saveCloudProgress(user.id, newProgress);
      if (saved) {
        terakhirDisimpanRef.current = JSON.stringify(saved);
        if (!samaIsi(saved, progressRef.current)) {
          newProgress = saved;
          setProgress(newProgress);
          saveLocalProgress(newProgress, user.id);
          if (saved.streak !== streakSebelum || saved.streakDate !== tanggalSebelum) {
            catatRiwayatStreak(user.id, streakSebelum, tanggalSebelum, saved.streak, saved.streakDate, 'gabung-cloud');
          }
        }
      }
      setSyncStatus('Tersimpan');
      initializedRef.current = true;
      if (retryIntervalRef.current) {
        clearInterval(retryIntervalRef.current);
        retryIntervalRef.current = null;
      }
    } catch (e) {
      setSyncStatus('Offline, tersimpan di perangkat ini');
    }
  };

  // Sync logic on mount or user login
  useEffect(() => {
    if (apakahModeLokal()) {
      setSyncStatus('Mode lokal: progres tidak disimpan ke akun');
      const currentUserId = user?.id || getCurrentUserId();
      const localProg = getLocalProgress(currentUserId) || makeDefaultProgress();
      setProgress(localProg);
      return;
    }

    if (authLoading) return;
    if (!user) {
      setSyncStatus('Offline, tersimpan di perangkat ini');
      setProgress(makeDefaultProgress());
      initializedRef.current = false;
      terakhirDisimpanRef.current = null;
      setCurrentUserId(null);
      if (timerRef.current) clearTimeout(timerRef.current);
      if (retryIntervalRef.current) clearInterval(retryIntervalRef.current);
      return;
    }

    initSync();

    // Auto-retry fetch/sync if failed
    retryIntervalRef.current = setInterval(() => {
      if (!initializedRef.current && user) {
        initSync();
      }
    }, 30000);

    return () => {
      if (retryIntervalRef.current) clearInterval(retryIntervalRef.current);
    };
  }, [user, authLoading]);

  // Debounce save (1s)
  useEffect(() => {
    if (apakahModeLokal() || !user || !initializedRef.current) return;
    if (timerRef.current) clearTimeout(timerRef.current);

    const progressStr = JSON.stringify(progress);
    if (terakhirDisimpanRef.current === progressStr) {
      return;
    }

    setSyncStatus('Menyimpan...');
    timerRef.current = setTimeout(async () => {
      try {
        const streakSebelum = progressRef.current.streak;
        const tanggalSebelum = progressRef.current.streakDate;
        const saved = await saveCloudProgress(user.id, progressRef.current);
        if (saved) {
          terakhirDisimpanRef.current = JSON.stringify(saved);
          if (!samaIsi(saved, progressRef.current)) {
            setProgress(saved);
            saveLocalProgress(saved, user.id);
            if (saved.streak !== streakSebelum || saved.streakDate !== tanggalSebelum) {
              catatRiwayatStreak(user.id, streakSebelum, tanggalSebelum, saved.streak, saved.streakDate, 'gabung-cloud');
            }
          }
        }
        setSyncStatus('Tersimpan');
      } catch (e) {
        setSyncStatus('Offline, tersimpan di perangkat ini');
      }
    }, 1000);

    return () => clearTimeout(timerRef.current);
  }, [progress, user]);

  // Handle visibility & focus
  useEffect(() => {
    if (apakahModeLokal() || !user || !initializedRef.current) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        const progressStr = JSON.stringify(progressRef.current);
        if (terakhirDisimpanRef.current === progressStr) return;

        const streakSebelum = progressRef.current.streak;
        const tanggalSebelum = progressRef.current.streakDate;
        saveCloudProgress(user.id, progressRef.current)
          .then((saved) => {
            if (saved) {
              terakhirDisimpanRef.current = JSON.stringify(saved);
              if (!samaIsi(saved, progressRef.current)) {
                setProgress(saved);
                saveLocalProgress(saved, user.id);
                if (saved.streak !== streakSebelum || saved.streakDate !== tanggalSebelum) {
                  catatRiwayatStreak(user.id, streakSebelum, tanggalSebelum, saved.streak, saved.streakDate, 'gabung-cloud');
                }
              }
            }
          })
          .catch(() => {});
      }
    };

    const handleFocus = async () => {
      if (!initializedRef.current) {
        initSync();
        return;
      }
      try {
        const cloudFetch = await fetchCloudProgress(user.id);
        if (cloudFetch.ok && cloudFetch.data) {
          const streakSebelum = progressRef.current.streak;
          const tanggalSebelum = progressRef.current.streakDate;
          const merged = mergeProgress(progressRef.current, cloudFetch.data);
          if (!samaIsi(merged, progressRef.current)) {
            setProgress(merged);
            saveLocalProgress(merged, user.id);
            if (merged.streak !== streakSebelum || merged.streakDate !== tanggalSebelum) {
              catatRiwayatStreak(user.id, streakSebelum, tanggalSebelum, merged.streak, merged.streakDate, 'gabung-cloud');
            }
          }
        }
      } catch (e) {}
    };

    const handleOnline = () => {
      if (!initializedRef.current) initSync();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('online', handleOnline);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('online', handleOnline);
    };
  }, [user]);

  // Handle multi-tab storage synchronization
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      const currentUserId = user?.id || getCurrentUserId();
      const targetKey = getStorageKey(currentUserId);
      if (e.key === targetKey && e.newValue) {
        try {
          const remoteProgress: UserProgress = JSON.parse(e.newValue);
          if (samaIsi(remoteProgress, progressRef.current)) {
            return;
          }
          const streakSebelum = progressRef.current.streak;
          const tanggalSebelum = progressRef.current.streakDate;
          const merged = mergeProgress(progressRef.current, remoteProgress);
          if (!samaIsi(merged, progressRef.current)) {
            setProgress(merged);
            if (JSON.stringify(merged) !== e.newValue) {
              saveLocalProgress(merged, currentUserId);
            }
            if (merged.streak !== streakSebelum || merged.streakDate !== tanggalSebelum) {
              catatRiwayatStreak(user?.id, streakSebelum, tanggalSebelum, merged.streak, merged.streakDate, 'gabung-tab');
            }
          }
        } catch {}
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
    };
  }, [user]);

  const saveProgressState = (newProgress: UserProgress) => {
    try {
      if (!samaIsi(newProgress, progressRef.current)) {
        setProgress(newProgress);
        saveLocalProgress(newProgress, user?.id);
      }
    } catch (e) {}
  };

  const markLessonCompleted = (lessonId: string) => {
    setProgress((prev) => {
      const streakSebelum = prev.streak;
      const tanggalSebelum = prev.streakDate;
      let next = progresSetelahMateri(prev, lessonId);
      if (apakahModeLokal()) {
        next = {
          ...next,
          streak: prev.streak,
          streakDate: prev.streakDate,
        };
      }
      if (next === prev) return prev;
      saveProgressState(next);
      if (next.streak !== streakSebelum || next.streakDate !== tanggalSebelum) {
        catatRiwayatStreak(user?.id, streakSebelum, tanggalSebelum, next.streak, next.streakDate, `materi:${lessonId}`);
      }
      return next;
    });
  };

  const markCheckPassed = (lessonId: string) => {
    setProgress((prev) => {
      if (prev.passedChecks?.includes(lessonId)) return prev;
      const nextProgress = {
        ...prev,
        passedChecks: [...(prev.passedChecks || []), lessonId],
      };
      saveProgressState(nextProgress);
      return nextProgress;
    });
  };

  const touchActivity = () => {
    setProgress((prev) => {
      const today = new Date().toISOString().split('T')[0];
      if (
        prev.lastActiveDate === today &&
        prev.maxSeenDate &&
        prev.maxSeenDate >= today
      )
        return prev;
      const nextProgress = {
        ...prev,
        lastActiveDate: today,
        maxSeenDate:
          prev.maxSeenDate && prev.maxSeenDate > today
            ? prev.maxSeenDate
            : today,
      };
      saveProgressState(nextProgress);
      return nextProgress;
    });
  };

  const importProgress = (data: any) => {
    if (
      data &&
      typeof data === 'object' &&
      Array.isArray(data.completedLessons) &&
      typeof data.xp === 'number' &&
      typeof data.streak === 'number' &&
      typeof data.lastActiveDate === 'string' &&
      data.moduleStatus &&
      typeof data.moduleStatus === 'object'
    ) {
      const today = toISODate(new Date());
      saveProgressState({
        completedLessons: data.completedLessons,
        moduleStatus: data.moduleStatus,
        quizScores: data.quizScores || {},
        xp: data.xp,
        streak: data.streak,
        streakDate: data.streakDate,
        lastActiveDate: data.lastActiveDate,
        maxSeenDate:
          data.maxSeenDate && data.maxSeenDate > today
            ? data.maxSeenDate
            : today,
        version: data.version || 1,
        unlockAll:
          !!data.unlockAll ||
          (import.meta.env.DEV && import.meta.env.VITE_UNLOCK_ALL === 'true'),
        justReset: false,
      });
      return true;
    }

    if (import.meta.env.DEV && import.meta.env.VITE_UNLOCK_ALL === 'true') {
      setProgress((prev) => {
        const next = { ...prev, unlockAll: true };
        saveProgressState(next);
        return next;
      });
    }

    return false;
  };

  const toggleUnlockAll = (enabled: boolean) => {
    setProgress((prev) => {
      const nextProgress = { ...prev, unlockAll: enabled };
      saveProgressState(nextProgress);
      return nextProgress;
    });
  };

  const resetKelas = (courseId: string) => {
    setProgress((prev) => {
      const next = resetSatuKelas(prev, courseId);
      saveProgressState(next);
      return next;
    });
  };

  const resetModul = (moduleId: string) => {
    setProgress((prev) => {
      const next = resetSatuModul(prev, moduleId);
      saveProgressState(next);
      return next;
    });
  };

  const addXP = (amount: number) => {
    setProgress((prev) => {
      const nextProgress = { ...prev, xp: prev.xp + amount };
      saveProgressState(nextProgress);
      return nextProgress;
    });
  };

  const saveQuizScore = (moduleId: string, score: number, passed: boolean) => {
    setProgress((prev) => {
      const baru = gabungSkorQuiz(prev.quizScores[moduleId], score, passed);
      if (!baru) return prev;
      const nextProgress = {
        ...prev,
        quizScores: {
          ...prev.quizScores,
          [moduleId]: baru,
        },
      };
      saveProgressState(nextProgress);
      return nextProgress;
    });
  };

  const catatJawabanSalah = (
    kunci: string,
    jenis: 'cek' | 'quiz',
    sumber: string
  ) => {
    setProgress((prev) => {
      const updated = catatSalah(prev.latihanUlang, kunci, jenis, sumber);
      const nextProgress = {
        ...prev,
        latihanUlang: updated,
      };
      saveProgressState(nextProgress);
      return nextProgress;
    });
  };

  const catatJawabanLatihan = (kunci: string, benar: boolean) => {
    setProgress((prev) => {
      const updated = benar
        ? catatBenar(prev.latihanUlang, kunci)
        : catatSalahLatihan(prev.latihanUlang, kunci);
      const nextProgress = {
        ...prev,
        latihanUlang: updated,
      };
      saveProgressState(nextProgress);
      return nextProgress;
    });
  };

  const flushKeCloud = async (): Promise<boolean> => {
    if (apakahModeLokal()) return true;
    if (!user || !initializedRef.current) return false;
    if (timerRef.current) clearTimeout(timerRef.current);
    try {
      const streakSebelum = progressRef.current.streak;
      const tanggalSebelum = progressRef.current.streakDate;
      const saved = await saveCloudProgress(user.id, progressRef.current);
      if (saved) {
        terakhirDisimpanRef.current = JSON.stringify(saved);
        if (!samaIsi(saved, progressRef.current)) {
          setProgress(saved);
          saveLocalProgress(saved, user.id);
          if (saved.streak !== streakSebelum || saved.streakDate !== tanggalSebelum) {
            catatRiwayatStreak(user.id, streakSebelum, tanggalSebelum, saved.streak, saved.streakDate, 'gabung-cloud');
          }
        }
      }
      setSyncStatus('Tersimpan');
      return true;
    } catch (e) {
      setSyncStatus('Offline, tersimpan di perangkat ini');
      return false;
    }
  };

  const activeUnlockAll = isAdmin ? progress.unlockAll : false;

  return (
    <ProgressContext.Provider
      value={{
        progress: { ...progress, unlockAll: activeUnlockAll },
        markLessonCompleted,
        markCheckPassed,
        importProgress,
        toggleUnlockAll,
        resetKelas,
        resetModul,
        addXP,
        saveQuizScore,
        catatJawabanSalah,
        catatJawabanLatihan,
        touchActivity,
        streakHariIni: apakahModeLokal()
          ? 0
          : streakTampil(progress.streak, progress.streakDate, tanggalLokal()),
        flushKeCloud,
        syncStatus,
      }}
    >
      {children}
    </ProgressContext.Provider>
  );
}

export function useProgress() {
  const context = useContext(ProgressContext);
  if (!context) {
    throw new Error('useProgress must be used within a ProgressProvider');
  }
  return context;
}
