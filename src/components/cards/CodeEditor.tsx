import { useMemo, useRef, useEffect, useState, useContext } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { EditorView } from '@codemirror/view';
import { ekstensiBahasa } from '../../lib/editorBahasa';
import { lipatMenjorok } from '../../lib/editorLipat';
import { EditorPintar, ekstensiJavaPintar } from '../../lib/editorJavaPintar';

const temaGeser = EditorView.theme({
  '.cm-scroller': {
    overflowX: 'auto',
    backgroundImage: 'linear-gradient(to left, #fff 40%, rgba(255,255,255,0)), radial-gradient(farthest-side at 100% 50%, rgba(0,0,0,.22), rgba(0,0,0,0))',
    backgroundPosition: 'right center, right center',
    backgroundRepeat: 'no-repeat',
    backgroundSize: '28px 100%, 12px 100%',
    backgroundAttachment: 'local, scroll',
  },
});

/** true di layar HP (lebar < 640px), ikut berubah kalau layar diputar. */
function useLayarSempit(): boolean {
  const kueri = '(max-width: 639px)';
  const cek = () => typeof window !== 'undefined' && !!window.matchMedia?.(kueri).matches;
  const [sempit, setSempit] = useState(cek);
  useEffect(() => {
    const mq = window.matchMedia?.(kueri);
    if (!mq?.addEventListener) return;
    const ubah = () => setSempit(mq.matches);
    mq.addEventListener('change', ubah);
    return () => mq.removeEventListener('change', ubah);
  }, []);
  return sempit;
}

/** One editor configuration for playgrounds and challenges in every supported language. */
export function CodeEditor({ value, onChange, language, resetKey = 0 }: {
  value: string;
  onChange: (value: string) => void;
  language: string;
  resetKey?: number;
}) {
  const view = useRef<EditorView | null>(null);
  const sempit = useLayarSempit();
  // Modul Java setelah Java Dasar: saran otomatis, template IntelliJ, dan tanda salah huruf besar/kecil.
  const pintar = useContext(EditorPintar) && language === 'java';
  const extensions = useMemo(() => [
    ...ekstensiBahasa(language),
    ...(pintar ? ekstensiJavaPintar() : []),
    // Layar HP: kode tidak dilipat supaya bentuknya utuh seperti di IDE; baris panjang digeser ke samping.
    // Bayangan di tepi kanan muncul selama masih ada kode yang tersembunyi di kanan.
    ...(sempit ? [temaGeser] : [EditorView.lineWrapping, lipatMenjorok]),
    EditorView.theme({ '&': { fontSize: sempit ? '13px' : '14px', lineHeight: '1.6', fontVariantLigatures: 'none' } }),
    EditorView.contentAttributes.of({ spellcheck: 'false', autocorrect: 'off', autocapitalize: 'off' }),
    EditorView.domEventHandlers({
      beforeinput(e, view) {
        if (e.data === '—' || e.data === '–') {
          e.preventDefault();
          const { from, to } = view.state.selection.main;
          view.dispatch({
            changes: { from, to, insert: '--' },
            selection: { anchor: from + 2 }
          });
          return true;
        }
        return false;
      }
    }),
  ], [language, sempit, pintar]);
  useEffect(() => {
    if (view.current) {
      view.current.scrollDOM.scrollLeft = 0;
      view.current.scrollDOM.scrollTop = 0;
    }
  }, [resetKey]);
  return <CodeMirror value={value} onChange={onChange} extensions={extensions}
    theme="light" basicSetup={{ lineNumbers: true }} minHeight="240px" maxHeight="70vh"
    onCreateEditor={(editor) => { view.current = editor; }} />;
}
