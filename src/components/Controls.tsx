import { Archive, Download, Image as Images } from "lucide-react";
import { SCALES, formatBytes, padNum, sanitizePrefix } from "../types";
import type { Status } from "../types";

interface Props {
  scale: number;
  whiteBg: boolean;
  prefix: string;
  disabled: boolean;
  status: Status;
  pageCount: number;
  totalBytes: number;
  selectedCount: number;
  zipPct: number | null;
  onScale: (v: number) => void;
  onBg: (v: boolean) => void;
  onPrefix: (v: string) => void;
  onZipAll: () => void;
  onZipSelected: () => void;
}

const seg = (active: boolean) =>
  `flex flex-col items-center rounded-lg border px-1 py-2 transition-all duration-150 active:scale-[0.96] ${
    active
      ? "border-pine bg-pine text-white shadow-sm"
      : "border-line bg-white text-ink-soft hover:border-pine/50 hover:text-pine-deep"
  }`;

function Label({ children }: { children: string }) {
  return (
    <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-ink-faint">
      {children}
    </p>
  );
}

export default function Controls({
  scale,
  whiteBg,
  prefix,
  disabled,
  status,
  pageCount,
  totalBytes,
  selectedCount,
  zipPct,
  onScale,
  onBg,
  onPrefix,
  onZipAll,
  onZipSelected,
}: Props) {
  const zipBusy = zipPct !== null;

  return (
    <div className="flex flex-col gap-4">
      {/* --- görüntü ayarları --- */}
      <section
        className={`anim-rise rounded-xl border border-line bg-card p-4 shadow-sm transition-opacity ${
          disabled ? "pointer-events-none opacity-55" : ""
        }`}
        style={{ animationDelay: "80ms" }}
      >
        <Label>Ölçek · çözünürlük</Label>
        <div className="grid grid-cols-4 gap-1.5">
          {SCALES.map((s) => (
            <button
              key={s.v}
              onClick={() => onScale(s.v)}
              className={seg(scale === s.v)}
              title={`${s.dpi} DPI çıktısı üretir`}
            >
              <span className="font-display text-[13.5px] font-bold leading-none">
                ×{s.v}
              </span>
              <span
                className={`mt-1 font-mono text-[9.5px] leading-none ${
                  scale === s.v ? "text-white/75" : "text-ink-faint"
                }`}
              >
                {s.dpi} dpi
              </span>
            </button>
          ))}
        </div>

        <div className="mt-4">
          <Label>Sayfa zemini</Label>
          <div className="grid grid-cols-2 gap-1.5">
            <button onClick={() => onBg(true)} className={seg(whiteBg)}>
              <span className="flex items-center gap-1.5 text-[12.5px] font-semibold">
                <span className="inline-block h-3.5 w-3.5 rounded-[4px] border border-black/15 bg-white" />
                Beyaz
              </span>
            </button>
            <button onClick={() => onBg(false)} className={seg(!whiteBg)}>
              <span className="flex items-center gap-1.5 text-[12.5px] font-semibold">
                <span className="checker inline-block h-3.5 w-3.5 rounded-[4px] border border-black/15" />
                Şeffaf
              </span>
            </button>
          </div>
          {!whiteBg && (
            <p className="mt-1.5 text-[11px] leading-snug text-ink-faint">
              Sayfanın beyaz zeminini atar; yazı ve görseller şeffaf PNG olarak
              çıkar.
            </p>
          )}
        </div>

        <div className="mt-4">
          <Label>Dosya ön eki</Label>
          <input
            value={prefix}
            onChange={(e) => onPrefix(e.target.value)}
            placeholder="örn. matematik"
            className="w-full rounded-lg border border-line bg-white px-3 py-2 text-[13px] font-medium text-ink outline-none transition-all placeholder:text-ink-faint/70 focus:border-pine focus:ring-2 focus:ring-pine/20"
          />
          <p className="mt-1.5 truncate rounded-md bg-paper px-2.5 py-1.5 font-mono text-[11px] text-ink-soft">
            <span className="text-pine-deep">
              {sanitizePrefix(prefix) || "sayfa"}-sayfa-{padNum(1)}.png
            </span>
            <span className="text-ink-faint"> · {padNum(2)}.png · …</span>
          </p>
        </div>
      </section>

      {/* --- indirme --- */}
      <section
        className="anim-rise rounded-xl border border-line bg-card p-4 shadow-sm"
        style={{ animationDelay: "140ms" }}
      >
        {status === "ready" ? (
          <>
            <div className="flex items-baseline justify-between">
              <Label>İndirme</Label>
              <span className="font-mono text-[11px] text-ink-faint">
                {pageCount} PNG · {formatBytes(totalBytes)}
              </span>
            </div>
            <button
              onClick={onZipAll}
              disabled={zipBusy}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-pine px-3 py-2.5 text-[13.5px] font-semibold text-white shadow-sm transition-all hover:bg-pine-deep active:scale-[0.98] disabled:cursor-wait"
            >
              <Archive className="h-4 w-4" />
              {zipBusy ? `ZIP hazırlanıyor… %${zipPct}` : "Tümünü ZIP olarak indir"}
            </button>
            {zipBusy && (
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                <div
                  className="stripes-bar h-full rounded-full bg-pine transition-[width] duration-200"
                  style={{ width: `${Math.max(3, zipPct)}%` }}
                />
              </div>
            )}
            <button
              onClick={onZipSelected}
              disabled={selectedCount === 0 || zipBusy}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-pine/40 bg-white px-3 py-2.5 text-[13px] font-semibold text-pine-deep transition-all hover:bg-pine-tint active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Download className="h-4 w-4" />
              Seçilenleri indir ({selectedCount})
            </button>
            <p className="mt-2.5 text-center text-[11px] text-ink-faint">
              Kartların sol üstündeki kutucuktan sayfa seçebilirsin.
            </p>
          </>
        ) : (
          <div className="flex items-center gap-3 py-1">
            <span
              className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${
                status === "rendering"
                  ? "bg-ember-tint text-ember"
                  : "bg-paper text-ink-faint"
              }`}
            >
              <Images
                className={`h-4.5 w-4.5 ${status === "rendering" ? "blink-soft" : ""}`}
              />
            </span>
            <p className="text-[12px] leading-snug text-ink-soft">
              {status === "rendering"
                ? "PNG'ler hazırlanıyor — indirme seçenekleri birazdan burada."
                : "PDF yüklendiğinde tek tek veya toplu ZIP indirme burada belirir."}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
