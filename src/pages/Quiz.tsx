import { useState, useEffect, useRef } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import { RotateCcw, AlertTriangle, X, Check, ChevronLeft } from 'lucide-react';
import { useKonfirmasi } from '../components/ui/DialogKonfirmasi';
import MenuRamping from '../components/layout/MenuRamping';
import { useProgress } from '../context/ProgressContext';
import { coursesData, getModule, getQuizQuestions, checkModuleUnlocked, getVisibleLessons } from '../lib/content';
import type { QuizQuestion } from '../types/schema';
import {
  prepareQuiz,
  calculateScore,
  isPassingScore,
  PASSING_SCORE,
} from '../lib/quizLogic';
import CodeMirror from '@uiw/react-codemirror';
import { LembarSoal, uraiLembarSoal } from '../components/cards/LembarSoal';
import { EditorView } from '@codemirror/view';
import { ekstensiBahasa } from '../lib/editorBahasa';
import {
  ambilCadanganQuiz,
  simpanCadanganQuiz,
  hapusCadanganQuiz,
  periksaPembaruanSaatPindahQuiz,
} from '../lib/pembaruanAplikasi';
import { kunciQuiz } from '../lib/latihanUlang';
import { useCtrlEnter } from '../lib/ctrlEnter';

/** Huruf pilihan jawaban: A, B, C, D, ... */
const hurufPilihan = (i: number) => String.fromCharCode(65 + i);

export default function QuizPage() {
  const { moduleId } = useParams();
  const mod = getModule(moduleId || '');
  const course = coursesData.find((c) => c.id === (mod?.courseId || 'java'));
  const language = course?.language || 'java';
  
  const { progress, saveQuizScore, catatJawabanSalah, addXP, touchActivity } = useProgress();
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // State for quiz execution
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [isFinished, setIsFinished] = useState(false);
  const konfirmasi = useKonfirmasi();
  const deretNomor = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Load quiz from content
    const loadQuiz = async () => {
      try {
        // Pakai satu sumber pencocokan modul (content.ts) supaya quiz modul lain
        // tidak pernah terpilih. Dulu '-dasar/quiz.json' cocok dengan folder
        // js-module-01-dasar sehingga Quiz Java Dasar memuat soal JavaScript.
        const quizData = getQuizQuestions(moduleId || '');

        if (!quizData || quizData.length === 0) {
          setError('Quiz belum tersedia.');
          setLoading(false);
          return;
        }

        const cadangan = ambilCadanganQuiz(moduleId || '');
        if (cadangan && cadangan.questions && cadangan.questions.length > 0) {
          setQuestions(cadangan.questions);
          setCurrentIndex(cadangan.index);
          setAnswers(cadangan.answers || {});
        } else {
          setQuestions(prepareQuiz(quizData, 20));
          setCurrentIndex(0);
          setAnswers({});
        }
      } catch {
        setError('Quiz belum tersedia.');
      }
      setLoading(false);
    };

    loadQuiz();
  }, [moduleId]);

  useEffect(() => {
    if (!moduleId || isFinished || questions.length === 0) return;
    simpanCadanganQuiz(moduleId, currentIndex, answers, questions);
  }, [moduleId, currentIndex, answers, questions, isFinished]);

  // Jawaban dikunci setelah dipilih, karena jawaban yang benar langsung ditampilkan (permintaan Lingga 6 Des).
  const handleSelect = (optionIndex: number) => {
    setAnswers((prev) => (prev[currentIndex] !== undefined ? prev : { ...prev, [currentIndex]: optionIndex }));
  };

  const pindahKe = (idx: number) => {
    if (idx < 0 || idx >= questions.length || idx === currentIndex) return;
    if (periksaPembaruanSaatPindahQuiz(moduleId || '', idx, answers, questions)) {
      return;
    }
    setCurrentIndex(idx);
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      pindahKe(currentIndex + 1);
    } else {
      void cobaSelesai();
    }
  };

  // Soal yang dilewati boleh tetap kosong, tapi pengguna ditanya dulu (pilihan Lingga 6 Des).
  const cobaSelesai = async () => {
    const kosong = questions.map((_, i) => i).filter((i) => answers[i] === undefined);
    if (kosong.length > 0) {
      const nomor = kosong.map((i) => i + 1).join(', ');
      const tetap = await konfirmasi({
        judul: `Masih ada ${kosong.length} soal belum dijawab`,
        pesan: `Soal nomor ${nomor} belum dijawab. Soal yang tidak dijawab dihitung salah.`,
        teksYa: 'TETAP SELESAI',
        teksBatal: 'KEMBALI KE SOAL',
      });
      if (!tetap) {
        setCurrentIndex(kosong[0]);
        return;
      }
    }
    finishQuiz();
  };

  const finishQuiz = () => {
    hapusCadanganQuiz();
    setIsFinished(true);
    const score = calculateScore(questions, answers);
    const passed = isPassingScore(score);

    touchActivity();
    saveQuizScore(moduleId || '', score, passed);
    if (passed) {
      addXP(50); // Big XP bonus for passing quiz
    }

    questions.forEach((q, idx) => {
      if (answers[idx] === undefined || answers[idx] !== q.answer) {
        catatJawabanSalah(kunciQuiz(q), 'quiz', moduleId || '');
      }
    });
  };

  const lanjutKeyboard = useRef<() => void>(() => {});
  lanjutKeyboard.current = () => {};
  useCtrlEnter(() => lanjutKeyboard.current());

  useEffect(() => {
    const tombol = deretNomor.current?.querySelector<HTMLElement>('[aria-current="step"]');
    tombol?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
  }, [currentIndex]);

  // Penjaga kunci quiz: modul harus terbuka dan semua pelajarannya selesai
  // (sama dengan syarat tombol Quiz di halaman modul). Setelah quiz selesai
  // hasilnya tetap tampil.
  if (mod && !isFinished) {
    if (!checkModuleUnlocked(mod, progress)) {
      return <Navigate to={`/kelas/${mod.courseId || 'java'}`} replace />;
    }
    const semuaSelesai = getVisibleLessons(mod.id).every((l) =>
      progress.completedLessons.includes(l.id)
    );
    if (!progress.unlockAll && !semuaSelesai) {
      return <Navigate to={`/module/${mod.id}`} replace />;
    }
  }

  if (loading) {
    return <div className="p-8 text-center">Memuat quiz...</div>;
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4 text-center">
        <div className="bg-white p-8 rounded-2xl shadow-xl max-w-sm w-full space-y-4">
          <AlertTriangle className="w-12 h-12 text-yellow-500 mx-auto" />
          <h2 className="text-xl font-bold">{error}</h2>
          <Link
            to={`/module/${moduleId}`}
            className="inline-block bg-blue-600 text-white font-bold py-2 px-6 rounded-xl"
          >
            Kembali ke Modul
          </Link>
        </div>
      </div>
    );
  }

  if (isFinished) {
    const correctCount = questions.filter(
      (q, i) => answers[i] === q.answer
    ).length;
    const score = calculateScore(questions, answers);
    const passed = isPassingScore(score);

    return (
      <>
        <MenuRamping
          kembaliKe={`/kelas/${course?.id ?? 'java'}?modul=${mod?.id ?? moduleId}`}
          kembaliLabel={mod?.title ?? 'Kelas'}
          judul={`Quiz · ${mod?.title ?? ''}`}
          posisi={questions.length - 1}
          total={questions.length}
        />
        <div className="max-w-2xl mx-auto p-4 py-8 space-y-8 relative z-0">
        <svg
          className="fixed inset-0 w-full h-full pointer-events-none z-[-1] opacity-[0.06]"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="50vw" cy="50vh" r="40vw" fill="var(--color-primary)" />
        </svg>
        <div className="brutal-card p-8 rounded-2xl text-center space-y-6">
          {passed ? (
            <div className="flex justify-center mb-2">
              <img
                src={`${import.meta.env.BASE_URL}illustrations/undraw_done_erdp.svg`}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="pointer-events-none w-full max-w-[200px]"
                onError={(e) => (e.currentTarget.style.display = 'none')}
              />
            </div>
          ) : (
            <div className="w-24 h-24 rounded-full flex items-center justify-center mx-auto bg-[var(--color-danger)] brutal-border text-white">
              <X className="w-12 h-12" />
            </div>
          )}
          <div>
            <h2 className="text-3xl font-extrabold mb-2">
              {passed ? 'Lulus!' : 'Belum Lulus'}
            </h2>
            <p className="text-gray-700 font-bold">
              Skor Anda: <span className="text-black text-xl">{score}%</span>
            </p>
            <p className="text-sm text-gray-500 mt-1 font-bold">
              Syarat lulus: {PASSING_SCORE}%
            </p>
          </div>
          <div className="flex gap-4">
            <button
              onClick={() => window.location.reload()}
              className="flex-1 brutal-btn bg-white hover:bg-gray-100 text-gray-800 font-bold py-3 px-6 rounded-xl flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-5 h-5" /> Ulangi
            </button>
            <Link
              to={`/module/${moduleId}`}
              className="flex-1 brutal-btn bg-[var(--color-primary)] text-white font-bold py-3 px-6 rounded-xl flex items-center justify-center"
            >
              Selesai
            </Link>
          </div>
        </div>

        {/* Review wrong answers */}
        <div className="space-y-4">
          <h3 className="font-bold text-xl px-2">Pembahasan Jawaban Salah</h3>
          {questions.map((q, i) => {
            if (answers[i] === q.answer) return null;
            return (
              <div
                key={i}
                className="bg-white border border-red-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex gap-3">
                  <div className="shrink-0 w-8 h-8 bg-red-100 text-red-600 rounded-full flex items-center justify-center font-bold">
                    {i + 1}
                  </div>
                  <div className="font-bold text-lg [overflow-wrap:anywhere]">{q.question}</div>
                </div>
                {q.code && language === 'excel' && uraiLembarSoal(q.code) && <LembarSoal kode={q.code} />}
                {q.code && !(language === 'excel' && uraiLembarSoal(q.code)) && (
                  <div className="border rounded-lg overflow-hidden border-gray-300">
                    <CodeMirror
                      value={q.code}
                      extensions={[...ekstensiBahasa(language), EditorView.lineWrapping]}
                      theme="light"
                      readOnly={true}
                    />
                  </div>
                )}
                <div className="space-y-2 pl-11">
                  <div className="p-3 bg-red-50 border border-red-100 rounded-lg text-sm">
                    <span className="font-bold text-red-700">
                      Jawaban Anda:{' '}
                    </span>
                    {answers[i] !== undefined ? `${hurufPilihan(answers[i])}. ${q.options[answers[i]]}` : 'Tidak dijawab'}
                  </div>
                  <div className="p-3 bg-green-50 border border-green-100 rounded-lg text-sm">
                    <span className="font-bold text-green-700">
                      Jawaban Benar:{' '}
                    </span>
                    {hurufPilihan(q.answer)}. {q.options[q.answer]}
                  </div>
                </div>
                <div className="pl-11 mt-2 text-sm text-gray-600 bg-gray-50 p-3 rounded-lg border border-gray-100">
                  <span className="font-bold text-gray-800">Penjelasan:</span>{' '}
                  {q.explanation}
                </div>
              </div>
            );
          })}
          {correctCount === questions.length && (
            <p className="text-center text-gray-500 py-4">
              Luar biasa! Tidak ada jawaban yang salah.
            </p>
          )}
        </div>
      </div>
      </>
    );
  }

  const q = questions[currentIndex];
  const jawaban = answers[currentIndex];
  const hasAnswered = jawaban !== undefined;
  const benar = hasAnswered && jawaban === q.answer;
  const terakhir = currentIndex === questions.length - 1;

  lanjutKeyboard.current = () => {
    if (hasAnswered) handleNext();
  };

  return (
    <div className="flex flex-col min-h-dvh bg-[var(--color-bg-base)] relative z-0">
      <MenuRamping
        kembaliKe={`/kelas/${course?.id ?? 'java'}?modul=${mod?.id ?? moduleId}`}
        kembaliLabel={mod?.title ?? 'Kelas'}
        judul={`Quiz · ${mod?.title ?? ''}`}
        posisi={currentIndex}
        total={questions.length}
      />
      <svg
        className="fixed inset-0 w-full h-full pointer-events-none z-[-1] opacity-[0.06]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="50vw" cy="50vh" r="40vw" fill="var(--color-accent)" />
      </svg>
      <div className="flex-1 flex flex-col items-center md:py-6">
        <div className="w-full h-[calc(100dvh-60px)] lg:h-[calc(100dvh-64px)] max-w-[100vw] sm:max-w-xl md:max-w-3xl md:h-[calc(100dvh-64px-48px)] md:rounded-2xl bg-white flex flex-col brutal-border relative overflow-hidden">
          <nav aria-label="Nomor soal" className="border-b bg-white">
            <div ref={deretNomor} className="flex gap-1.5 overflow-x-auto px-4 py-3" data-testid="deret-nomor">
              {questions.map((soal, i) => {
                const j = answers[i];
                const status = j === undefined ? 'belum dijawab' : j === soal.answer ? 'benar' : 'salah';
                const warna =
                  j === undefined
                    ? 'bg-gray-100 text-gray-600 border-gray-300'
                    : j === soal.answer
                      ? 'bg-green-100 text-green-800 border-green-500'
                      : 'bg-red-100 text-red-700 border-red-400';
                return (
                  <button
                    key={i}
                    onClick={() => pindahKe(i)}
                    aria-label={`Soal ${i + 1}, ${status}`}
                    aria-current={i === currentIndex ? 'step' : undefined}
                    className={`shrink-0 w-9 h-9 rounded-lg border-2 text-sm font-bold ${warna} ${
                      i === currentIndex ? 'ring-2 ring-offset-1 ring-blue-600' : ''
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
          </nav>
          <main className="flex-1 overflow-y-auto p-6 pb-32 space-y-6">
          <p className="text-sm font-bold text-gray-500">Soal {currentIndex + 1} dari {questions.length}</p>
          <h3 className="font-bold text-xl [overflow-wrap:anywhere]">{q.question}</h3>

          {/* Soal Excel tampil sebagai potongan lembar kerja, bukan editor kode bernomor baris. */}
          {q.code && language === 'excel' && uraiLembarSoal(q.code) && <LembarSoal kode={q.code} />}
          {q.code && !(language === 'excel' && uraiLembarSoal(q.code)) && (
            <div className="border rounded-lg overflow-hidden border-gray-300">
              <CodeMirror
                value={q.code}
                extensions={[...ekstensiBahasa(language), EditorView.lineWrapping]}
                theme="light"
                readOnly={true}
                basicSetup={{ lineNumbers: true }}
              />
            </div>
          )}

          <div className="space-y-3">
            {q.options.map((opt, i) => {
              const dipilih = jawaban === i;
              const kunci = hasAnswered && i === q.answer;
              const salahDipilih = hasAnswered && dipilih && !benar;
              const gaya = kunci
                ? 'border-green-500 bg-green-50 text-green-900'
                : salahDipilih
                  ? 'border-red-400 bg-red-50 text-red-800'
                  : hasAnswered
                    ? 'border-gray-200 text-gray-500'
                    : 'border-gray-200 hover:border-blue-300';
              const gayaHuruf = kunci
                ? 'bg-green-600 border-green-600 text-white'
                : salahDipilih
                  ? 'bg-red-500 border-red-500 text-white'
                  : 'bg-white border-gray-300 text-gray-700';
              return (
                <button
                  key={i}
                  onClick={() => handleSelect(i)}
                  disabled={hasAnswered}
                  aria-pressed={dipilih}
                  className={`w-full text-left p-4 rounded-xl border-2 transition-colors flex items-start gap-3 ${gaya}`}
                >
                  <span className={`shrink-0 w-7 h-7 rounded-full border-2 flex items-center justify-center text-sm font-bold ${gayaHuruf}`}>
                    {hurufPilihan(i)}
                  </span>
                  <span className="flex-1 pt-0.5 whitespace-pre-wrap break-words">{opt}</span>
                  {kunci && <Check className="shrink-0 w-5 h-5 mt-0.5 text-green-600" aria-label="Jawaban benar" />}
                  {salahDipilih && <X className="shrink-0 w-5 h-5 mt-0.5 text-red-500" aria-label="Jawabanmu" />}
                </button>
              );
            })}
          </div>

          {hasAnswered && (
            <div
              role="status"
              className={`rounded-xl border-2 p-4 space-y-1 ${benar ? 'border-green-500 bg-green-50' : 'border-red-400 bg-red-50'}`}
            >
              <p className={`font-bold ${benar ? 'text-green-800' : 'text-red-700'}`}>
                {benar ? 'Benar!' : `Kurang tepat. Jawaban yang benar: ${hurufPilihan(q.answer)}. ${q.options[q.answer]}`}
              </p>
              {q.explanation && <p className="text-sm text-gray-700 [overflow-wrap:anywhere]">{q.explanation}</p>}
            </div>
          )}
        </main>

        <footer className="p-4 border-t bg-white flex gap-3">
          <button
            onClick={() => pindahKe(currentIndex - 1)}
            disabled={currentIndex === 0}
            aria-label="Soal sebelumnya"
            className="shrink-0 border-2 border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-40 text-gray-800 font-bold py-3 px-4 rounded-xl flex items-center justify-center"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          {terakhir ? (
            <button
              onClick={() => void cobaSelesai()}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-xl flex items-center justify-center transition-colors"
            >
              Selesai & Lihat Hasil
              <kbd className="hidden lg:inline ml-2 rounded border border-white/60 px-1.5 py-0.5 font-mono text-[11px]">Ctrl+Enter</kbd>
            </button>
          ) : hasAnswered ? (
            <button
              onClick={handleNext}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-xl flex items-center justify-center transition-colors"
            >
              Selanjutnya
              <kbd className="hidden lg:inline ml-2 rounded border border-white/60 px-1.5 py-0.5 font-mono text-[11px]">Ctrl+Enter</kbd>
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="flex-1 border-2 border-gray-300 bg-white hover:bg-gray-50 text-gray-800 font-bold py-3 px-6 rounded-xl flex items-center justify-center transition-colors"
            >
              Lewati dulu
            </button>
          )}
        </footer>
      </div>
    </div>
    </div>
  );
}
