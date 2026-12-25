import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

/**
 * Blok ```prompt di materi: teks prompt apa adanya (yang diketik pengguna) dan tampilan jadinya
 * (Markdown yang sudah dirender), supaya pemula tahu arti tanda seperti ##, -, dan `kode`.
 * Di HP kedua bagian bertumpuk, di layar lebar berdampingan.
 */
export function PratinjauPrompt({ teks }: { teks: string }) {
  const [tersalin, setTersalin] = useState(false);

  const salin = () => {
    navigator.clipboard?.writeText(teks).then(
      () => {
        setTersalin(true);
        setTimeout(() => setTersalin(false), 2000);
      },
      () => {},
    );
  };

  const judulBagian =
    'flex items-center justify-between gap-2 px-3 py-2 border-b-2 border-[var(--color-text-main)] text-[12px] leading-4 font-extrabold uppercase tracking-wide';

  return (
    <div data-testid="pratinjau-prompt" className="grid gap-3 lg:grid-cols-2">
      <div className="min-w-0 rounded-xl brutal-border bg-white overflow-hidden">
        <div className={`${judulBagian} bg-[var(--color-primary-light)]`}>
          <span>Yang kamu ketik</span>
          <button
            type="button"
            onClick={salin}
            className="px-2 py-0.5 rounded border-2 border-[var(--color-text-main)] bg-white normal-case tracking-normal text-[12px] font-bold"
          >
            {tersalin ? 'Tersalin' : 'Salin'}
          </button>
        </div>
        <pre
          className="m-0 px-4 py-3 bg-[#1d1d1b] text-[#f5f1e6] font-mono text-[13px] leading-[21px] overflow-x-auto"
          style={{ whiteSpace: 'pre', tabSize: 4 }}
        >
          {teks}
        </pre>
      </div>

      <div className="min-w-0 rounded-xl brutal-border bg-white overflow-hidden">
        <div className={`${judulBagian} bg-[#d9f2e3]`}>
          <span>Tampilannya</span>
        </div>
        <div
          data-testid="pratinjau-prompt-hasil"
          className="px-4 py-3 text-[15px] leading-6 flex flex-col gap-2 [&_h1]:m-0 [&_h1]:font-space [&_h1]:font-bold [&_h1]:text-[22px] [&_h1]:leading-7 [&_h2]:m-0 [&_h2]:font-space [&_h2]:font-bold [&_h2]:text-[18px] [&_h2]:leading-6 [&_h3]:m-0 [&_h3]:font-bold [&_h3]:text-[16px] [&_p]:m-0 [&_ul]:m-0 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:m-0 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-0.5 [&_strong]:font-bold [&_hr]:border-[var(--color-text-main)] [&_.contains-task-list]:list-none [&_.contains-task-list]:pl-1 [&_.task-list-item_input]:mr-1.5"
        >
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              pre: ({ children }: any) => (
                <pre className="m-0 px-3 py-2 bg-[#1d1d1b] text-[#f5f1e6] rounded-lg font-mono text-[13px] leading-5 overflow-x-auto [&_code]:bg-transparent [&_code]:border-0 [&_code]:p-0 [&_code]:text-inherit">
                  {children}
                </pre>
              ),
              code: ({ children }: any) => (
                <code className="font-mono text-[13px] bg-[var(--color-primary-light)] px-1.5 py-px border border-[var(--color-text-main)] rounded [overflow-wrap:anywhere]">
                  {children}
                </code>
              ),
            }}
          >
            {teks}
          </ReactMarkdown>
        </div>
      </div>
    </div>
  );
}
