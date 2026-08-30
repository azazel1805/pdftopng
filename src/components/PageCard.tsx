import { Check, Download, ZoomIn } from "lucide-react";
import type { PageImage } from "../types";
import { formatBytes, padNum } from "../types";

interface Props {
  pg: PageImage;
  index: number;
  selected: boolean;
  onToggle: () => void;
  onOpen: () => void;
  onDownload: () => void;
}

export default function PageCard({
  pg,
  index,
  selected,
  onToggle,
  onOpen,
  onDownload,
}: Props) {
  return (
    <article
      className={`anim-rise group relative flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-ink/10 ${
        selected ? "border-pine ring-2 ring-pine/25" : "border-line"
      }`}
      style={{ animationDelay: `${Math.min(index, 11) * 50}ms` }}
    >
      <button
        onClick={onToggle}
        aria-label={selected ? "Seçimi kaldır" : "Sayfayı seç"}
        className={`absolute left-2.5 top-2.5 z-10 grid h-6.5 w-6.5 place-items-center rounded-md border transition-all duration-150 active:scale-90 ${
          selected
            ? "border-pine bg-pine text-white shadow-sm"
            : "border-line-strong bg-white/95 text-transparent opacity-80 hover:border-pine hover:text-pine group-hover:opacity-100"
        }`}
      >
        <Check className="h-3.5 w-3.5" strokeWidth={3.2} />
      </button>

      <span className="absolute right-2.5 top-2.5 z-10 rounded-md bg-ink/85 px-2 py-0.5 font-mono text-[10.5px] font-medium text-white shadow-sm">
        S.{padNum(pg.page)}
      </span>

      <button
        onClick={onOpen}
        className="checker block w-full cursor-zoom-in"
        aria-label={`Sayfa ${pg.page} — büyük önizleme`}
      >
        <span className="relative flex h-52 items-center justify-center overflow-hidden p-3">
          <img
            src={pg.url}
            alt={`Sayfa ${pg.page} önizleme`}
            loading="lazy"
            className="max-h-full max-w-full rounded-[3px] object-contain shadow-md shadow-ink/15 transition-transform duration-300 group-hover:scale-[1.04]"
          />
          <span className="pointer-events-none absolute inset-0 grid place-items-center opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            <span className="flex items-center gap-1.5 rounded-full bg-ink/85 px-3 py-1.5 text-[11.5px] font-semibold text-white shadow-lg">
              <ZoomIn className="h-3.5 w-3.5" />
              Önizle
            </span>
          </span>
        </span>
      </button>

      <footer className="mt-auto flex items-center justify-between gap-2 border-t border-line px-3 py-2">
        <span className="truncate font-mono text-[10.5px] text-ink-soft">
          {pg.width}×{pg.height} px · {formatBytes(pg.bytes)}
        </span>
        <button
          onClick={onDownload}
          aria-label={`Sayfa ${pg.page} PNG indir`}
          className="grid h-7.5 w-7.5 shrink-0 place-items-center rounded-lg border border-line text-ink-soft transition-all hover:border-pine hover:bg-pine hover:text-white active:scale-90"
        >
          <Download className="h-3.5 w-3.5" />
        </button>
      </footer>
    </article>
  );
}
