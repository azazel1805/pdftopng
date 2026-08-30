import { useEffect } from "react";
import { ChevronLeft, ChevronRight, Download, X } from "lucide-react";
import type { PageImage } from "../types";
import { formatBytes, padNum } from "../types";

interface Props {
  pages: PageImage[];
  index: number;
  fileName: string;
  onClose: () => void;
  onNav: (dir: 1 | -1) => void;
  onDownload: (pg: PageImage) => void;
}

export default function Lightbox({
  pages,
  index,
  fileName,
  onClose,
  onNav,
  onDownload,
}: Props) {
  const pg = pages[index];

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") onNav(1);
      else if (e.key === "ArrowLeft") onNav(-1);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose, onNav]);

  if (!pg) return null;

  const navBtn =
    "grid h-11 w-11 place-items-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur transition-all hover:bg-white/25 active:scale-90 disabled:cursor-not-allowed disabled:opacity-30";

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-ink/85 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <header
        className="flex items-center gap-3 px-4 py-3 sm:px-6"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="rounded-lg bg-white/10 px-3 py-1.5 font-mono text-[12px] font-medium text-white">
          Sayfa {padNum(pg.page)} · {index + 1} / {pages.length}
        </span>
        <span className="hidden font-mono text-[11.5px] text-white/60 sm:inline">
          {pg.width}×{pg.height} px · {formatBytes(pg.bytes)}
        </span>
        <span className="hidden max-w-[40vw] truncate font-mono text-[11.5px] text-white/45 md:inline">
          {fileName}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={() => onDownload(pg)}
            className="flex items-center gap-2 rounded-lg bg-pine px-3.5 py-2 text-[12.5px] font-semibold text-white shadow-sm transition-all hover:bg-pine-deep active:scale-[0.97]"
          >
            <Download className="h-4 w-4" />
            PNG indir
          </button>
          <button
            onClick={onClose}
            aria-label="Kapat"
            className="grid h-9 w-9 place-items-center rounded-lg border border-white/25 text-white/80 transition-all hover:bg-white/15 hover:text-white"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
      </header>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center gap-3 px-3 pb-6 sm:px-6"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className={navBtn}
          onClick={() => onNav(-1)}
          disabled={index === 0}
          aria-label="Önceki sayfa"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="checker anim-pop flex min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden rounded-xl p-4 shadow-2xl shadow-black/40">
          <img
            key={pg.page}
            src={pg.url}
            alt={`Sayfa ${pg.page} büyük önizleme`}
            className="anim-pop max-h-full max-w-full object-contain"
          />
        </div>

        <button
          className={navBtn}
          onClick={() => onNav(1)}
          disabled={index === pages.length - 1}
          aria-label="Sonraki sayfa"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
