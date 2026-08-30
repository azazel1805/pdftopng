import { useRef, useState } from "react";
import { FileText, Loader2, Upload } from "lucide-react";
import { formatBytes } from "../types";

interface Props {
  busy: boolean;
  progress: { page: number; total: number };
  fileName?: string;
  fileSize?: number;
  pageCount?: number;
  onFile: (f: File) => void;
  onReset: () => void;
}

export default function Dropzone({
  busy,
  progress,
  fileName,
  fileSize,
  pageCount,
  onFile,
  onReset,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(0);
  const dragging = drag > 0;

  const pick = (files: FileList | null) => {
    const f = files?.[0];
    if (f) onFile(f);
  };

  const pct =
    progress.total > 0
      ? Math.round((progress.page / progress.total) * 100)
      : 0;

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          pick(e.target.files);
          e.target.value = "";
        }}
      />

      {busy ? (
        <div className="anim-pop rounded-xl border border-line bg-surface p-5">
          <div className="flex items-center gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-pine" />
            <div>
              <p className="font-display text-sm font-semibold text-ink">
                PDF işleniyor
              </p>
              <p className="font-mono text-[11px] text-ink-faint">
                {progress.total > 0
                  ? `sayfa ${progress.page} / ${progress.total} · %${pct}`
                  : "dosya okunuyor…"}
              </p>
            </div>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-line">
            {progress.total > 0 ? (
              <div
                className="stripes-bar h-full rounded-full bg-pine transition-[width] duration-300"
                style={{ width: `${Math.max(4, pct)}%` }}
              />
            ) : (
              <div className="sweep-bar h-full w-1/3 rounded-full bg-pine" />
            )}
          </div>
        </div>
      ) : fileName ? (
        <div className="anim-pop rounded-xl border border-pine/35 bg-pine-tint/50 p-4">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-pine text-white shadow-sm">
              <FileText className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-sm font-semibold text-ink" title={fileName}>
                {fileName}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-ink-soft">
                {pageCount ?? "?"} sayfa
                {fileSize ? ` · ${formatBytes(fileSize)}` : ""}
              </p>
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => inputRef.current?.click()}
              className="flex-1 rounded-lg border border-pine/40 bg-white px-3 py-1.5 text-[12.5px] font-semibold text-pine-deep transition-all hover:bg-pine hover:text-white active:scale-[0.98]"
            >
              Dosyayı değiştir
            </button>
            <button
              onClick={onReset}
              className="rounded-lg border border-line bg-white px-3 py-1.5 text-[12.5px] font-medium text-ink-soft transition-all hover:border-danger/40 hover:text-danger active:scale-[0.98]"
            >
              Kaldır
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragEnter={(e) => {
            e.preventDefault();
            setDrag((d) => d + 1);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDrag((d) => Math.max(0, d - 1));
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(0);
            pick(e.dataTransfer.files);
          }}
          className={`group block w-full rounded-xl border-2 border-dashed px-5 py-8 text-center transition-all duration-200 ${
            dragging
              ? "scale-[1.015] border-pine bg-pine-tint/70 shadow-md"
              : "border-line-strong bg-surface hover:border-pine/60 hover:bg-pine-tint/30"
          }`}
        >
          <span
            className={`mx-auto grid h-14 w-14 place-items-center rounded-full bg-pine-tint text-pine transition-transform duration-200 ${
              dragging ? "-translate-y-1.5 scale-110" : "group-hover:-translate-y-1"
            }`}
          >
            <Upload className="h-6 w-6" />
          </span>
          <span className="mt-3 block font-display text-[15px] font-semibold text-ink">
            {dragging ? "Bırak, işlem başlasın" : "PDF'i buraya sürükle"}
          </span>
          <span className="mt-1 block text-[12.5px] text-ink-soft">
            ya da tıklayıp dosya seç
          </span>
          <span className="mt-3 inline-block rounded-full bg-ember-tint px-2.5 py-1 font-mono text-[10.5px] font-medium text-ember-deep">
            dosya cihazından çıkmaz · %100 tarayıcı içi
          </span>
        </button>
      )}
    </div>
  );
}
