import { useMemo, type ReactNode } from "react";
import { Check, Copy, Download } from "lucide-react";

interface Props {
  json: string;
  sizeLabel: string;
  count: number;
  hasTopics: boolean;
  copied: boolean;
  placeholder: string;
  onCopy: () => void;
  onDownload: () => void;
}

const TOKEN_RE =
  /("(?:\\.|[^"\\])*")(\s*:)?|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\b(?:true|false|null)\b/g;

function highlight(src: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let key = 0;
  TOKEN_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = TOKEN_RE.exec(src))) {
    if (m.index > last)
      out.push(
        <span key={key++} className="text-[#8ba396]">
          {src.slice(last, m.index)}
        </span>
      );
    if (m[1] !== undefined) {
      out.push(
        <span
          key={key++}
          className={m[2] ? "text-[#8fd8b4]" : "text-[#e9cb84]"}
        >
          {m[1]}
        </span>
      );
      if (m[2])
        out.push(
          <span key={key++} className="text-[#8ba396]">
            {m[2]}
          </span>
        );
    } else if (/^-?\d/.test(m[0])) {
      out.push(
        <span key={key++} className="text-[#f0a05f]">
          {m[0]}
        </span>
      );
    } else {
      out.push(
        <span key={key++} className="text-[#e08a8a]">
          {m[0]}
        </span>
      );
    }
    last = m.index + m[0].length;
  }
  if (last < src.length)
    out.push(
      <span key={key++} className="text-[#8ba396]">
        {src.slice(last)}
      </span>
    );
  return out;
}

export default function JsonPanel({
  json,
  sizeLabel,
  count,
  hasTopics,
  copied,
  placeholder,
  onCopy,
  onDownload,
}: Props) {
  const MAX = 160000;
  const view = useMemo(() => {
    const src = hasTopics ? json : placeholder;
    if (src.length > MAX)
      return src.slice(0, MAX) + '\n\n"… (önizleme kısaltıldı — indirme tam hâliyle yapılır)"';
    return src;
  }, [hasTopics, json, placeholder]);

  const nodes = useMemo(() => highlight(view), [view]);

  return (
    <aside className="flex h-full flex-col overflow-hidden rounded-2xl border border-panel-line bg-panel text-panel-text shadow-xl shadow-ink/15">
      <header className="flex items-center gap-2.5 border-b border-panel-line px-4 py-3">
        <span className="live-dot h-2 w-2 rounded-full bg-[#40c99e]" />
        <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-[#7fa08f]">
          JSON Çıktısı
        </span>
        <span className="ml-auto flex items-center gap-2 font-mono text-[10.5px] text-[#7fa08f]">
          {hasTopics && (
            <>
              <span className="rounded-md bg-panel-2 px-2 py-0.5 text-[#cfe4d8]">
                {count} konu
              </span>
              <span className="rounded-md bg-panel-2 px-2 py-0.5">{sizeLabel}</span>
            </>
          )}
        </span>
      </header>

      {!hasTopics && (
        <div className="border-b border-panel-line bg-panel-2/60 px-4 py-2">
          <p className="font-mono text-[10.5px] leading-snug text-[#7fa08f]">
            <span className="blink-soft mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#e9cb84] align-middle" />
            format önizlemesi — PDF yüklediğinde çıktı burada canlı oluşur
          </p>
        </div>
      )}

      <pre className="scroll-dark min-h-0 flex-1 overflow-auto whitespace-pre px-4 py-3.5 font-mono text-[11.8px] leading-[1.6]">
        {nodes}
      </pre>

      <footer className="grid grid-cols-2 gap-2 border-t border-panel-line p-3">
        <button
          onClick={onCopy}
          disabled={!hasTopics}
          className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-[13px] font-semibold transition-all active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 ${
            copied
              ? "border-[#40c99e]/50 bg-[#40c99e]/10 text-[#8fd8b4]"
              : "border-panel-line bg-panel-2 text-panel-text hover:border-[#40c99e]/50 hover:text-[#8fd8b4]"
          }`}
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Kopyalandı" : "Kopyala"}
        </button>
        <button
          onClick={onDownload}
          disabled={!hasTopics}
          className="flex items-center justify-center gap-2 rounded-lg bg-pine px-3 py-2.5 text-[13px] font-semibold text-white shadow-sm transition-all hover:bg-pine-deep active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Download className="h-4 w-4" />
          .json indir
        </button>
      </footer>
    </aside>
  );
}
