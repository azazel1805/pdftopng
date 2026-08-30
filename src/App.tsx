import { useCallback, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckSquare,
  Loader2,
  ShieldCheck,
  Square,
} from "lucide-react";
import Dropzone from "./components/Dropzone";
import Controls from "./components/Controls";
import PageCard from "./components/PageCard";
import Lightbox from "./components/Lightbox";
import ToastStack from "./components/Toasts";
import { describePdfError, renderPdfPages } from "./lib/render";
import {
  defaultPrefixFromName,
  formatBytes,
  padNum,
  sanitizePrefix,
} from "./types";
import type { PageImage, Status, ToastItem } from "./types";

/* ---------------- boş durum illüstrasyonu ---------------- */
function EmptyState() {
  return (
    <div className="anim-rise relative overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
      <div className="grid gap-8 p-7 sm:p-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center">
        <div className="relative">
          <svg
            viewBox="0 0 560 300"
            className="w-full"
            role="img"
            aria-label="PDF sayfasının PNG dosyalarına ayrılması"
          >
            {/* PDF sayfası */}
            <g className="anim-drift" style={{ "--rot": "-2deg" } as React.CSSProperties}>
              <rect x="42" y="46" width="150" height="200" rx="10" fill="#f9fbf8" stroke="#17221e" strokeWidth="2.5" />
              <path d="M152 46 h40 l-40 40 z" fill="#e2efe9" stroke="#17221e" strokeWidth="2.5" strokeLinejoin="round" />
              <rect x="62" y="108" width="110" height="8" rx="4" fill="#dbe3dc" />
              <rect x="62" y="126" width="92" height="8" rx="4" fill="#dbe3dc" />
              <rect x="62" y="144" width="104" height="8" rx="4" fill="#dbe3dc" />
              <rect x="62" y="162" width="70" height="8" rx="4" fill="#dbe3dc" />
              <rect x="62" y="196" width="46" height="24" rx="6" fill="#d97e0f" />
              <text x="85" y="213" textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff" fontFamily="Space Grotesk, sans-serif">
                PDF
              </text>
            </g>

            {/* kesikli ayraç okları */}
            <path d="M216 108 C 258 92, 282 92, 318 104" fill="none" stroke="#0e7b62" strokeWidth="2.5" strokeDasharray="7 7" strokeLinecap="round" />
            <path d="M216 150 C 262 150, 284 150, 318 150" fill="none" stroke="#0e7b62" strokeWidth="2.5" strokeDasharray="7 7" strokeLinecap="round" />
            <path d="M216 192 C 258 208, 282 208, 318 196" fill="none" stroke="#0e7b62" strokeWidth="2.5" strokeDasharray="7 7" strokeLinecap="round" />
            <path d="M310 96 l14 8 -14 8 z" fill="#0e7b62" />
            <path d="M310 142 l14 8 -14 8 z" fill="#0e7b62" />
            <path d="M310 188 l14 8 -14 8 z" fill="#0e7b62" />

            {/* PNG çerçeveleri */}
            <g className="anim-drift" style={{ animationDelay: "-4s" } as React.CSSProperties}>
              <rect x="336" y="58" width="106" height="82" rx="9" fill="#ffffff" stroke="#17221e" strokeWidth="2.5" />
              <circle cx="362" cy="82" r="8" fill="#faf0dd" stroke="#d97e0f" strokeWidth="2" />
              <path d="M344 128 l26 -30 18 20 12 -12 22 22 z" fill="#e2efe9" stroke="#0e7b62" strokeWidth="2" strokeLinejoin="round" />
              <rect x="408" y="116" width="42" height="20" rx="5" fill="#0e7b62" />
              <text x="429" y="130" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#fff" fontFamily="Space Grotesk, sans-serif">
                PNG
              </text>
            </g>
            <g className="anim-drift" style={{ animationDelay: "-8s" } as React.CSSProperties}>
              <rect x="352" y="160" width="106" height="82" rx="9" fill="#ffffff" stroke="#17221e" strokeWidth="2.5" />
              <circle cx="378" cy="184" r="8" fill="#faf0dd" stroke="#d97e0f" strokeWidth="2" />
              <path d="M360 230 l26 -30 18 20 12 -12 22 22 z" fill="#e2efe9" stroke="#0e7b62" strokeWidth="2" strokeLinejoin="round" />
              <rect x="424" y="218" width="42" height="20" rx="5" fill="#0e7b62" />
              <text x="445" y="232" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#fff" fontFamily="Space Grotesk, sans-serif">
                PNG
              </text>
            </g>
            <g className="anim-drift" style={{ animationDelay: "-12s" } as React.CSSProperties}>
              <rect x="452" y="104" width="86" height="68" rx="8" fill="#ffffff" stroke="#17221e" strokeWidth="2.5" opacity="0.85" />
              <circle cx="474" cy="124" r="6.5" fill="#faf0dd" stroke="#d97e0f" strokeWidth="2" />
              <path d="M459 162 l21 -24 15 16 10 -10 18 18 z" fill="#e2efe9" stroke="#0e7b62" strokeWidth="2" strokeLinejoin="round" />
            </g>
          </svg>
        </div>

        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-pine">
            PDF → PNG
          </p>
          <h2 className="mt-2 font-display text-[26px] font-bold leading-tight text-ink sm:text-[30px]">
            Her sayfa, kendi{" "}
            <span className="relative inline-block">
              PNG dosyası
              <svg
                viewBox="0 0 220 10"
                className="absolute -bottom-1 left-0 w-full"
                preserveAspectRatio="none"
              >
                <path
                  d="M3 7 C 60 2, 150 2, 217 6"
                  fill="none"
                  stroke="#d97e0f"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h2>
          <p className="mt-3 text-[14px] leading-relaxed text-ink-soft">
            PDF'i yükle; her sayfa yüksek çözünürlüklü bir PNG olarak çizilsin.
            Tek tek indir ya da tamamını tek ZIP'te topla.
          </p>

          <ol className="mt-5 space-y-3">
            {[
              "PDF'i sürükle — taranmış dosyalar dahil",
              "Ölçeği seç: ekrandan baskı kalitesine (×3)",
              "Sayfaları tek tek ya da ZIP olarak indir",
            ].map((s, i) => (
              <li key={s} className="flex items-start gap-3">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-ink font-mono text-[11.5px] font-semibold text-paper">
                  {i + 1}
                </span>
                <span className="text-[13.5px] font-medium text-ink">{s}</span>
              </li>
            ))}
          </ol>

          <div className="mt-6 flex flex-wrap gap-2">
            {["Sunucusuz · cihaz içinde", "Sınırsız sayfa", "Şeffaf zemin seçeneği"].map(
              (t) => (
                <span
                  key={t}
                  className="rounded-full border border-line bg-paper px-3 py-1 font-mono text-[10.5px] font-medium text-ink-soft"
                >
                  {t}
                </span>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- işleme bandı ---------------- */
function ProgressBanner({ progress }: { progress: { page: number; total: number } }) {
  return (
    <div className="anim-rise mb-4 flex items-center gap-2.5 rounded-xl border border-ember/35 bg-ember-tint/70 px-4 py-3">
      <Loader2 className="h-4.5 w-4.5 animate-spin text-ember-deep" />
      <p className="text-[13px] font-semibold text-ember-deep">
        PNG'ler çiziliyor
        {progress.total > 0 && (
          <span className="font-mono font-medium">
            {" "}
            — sayfa {progress.page} / {progress.total}
          </span>
        )}
      </p>
      <div className="ml-auto h-2 w-36 overflow-hidden rounded-full bg-white/70">
        <div
          className="stripes-bar h-full rounded-full bg-ember transition-[width] duration-300"
          style={{
            width: `${progress.total ? Math.max(5, (progress.page / progress.total) * 100) : 8}%`,
          }}
        />
      </div>
    </div>
  );
}

/* ---------------- uygulama ---------------- */
export default function App() {
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [progress, setProgress] = useState({ page: 0, total: 0 });
  const [docInfo, setDocInfo] = useState<{
    name: string;
    size: number;
    pages: number;
  } | null>(null);
  const [images, setImages] = useState<PageImage[]>([]);
  const [scale, setScale] = useState<number>(2);
  const [whiteBg, setWhiteBg] = useState(true);
  const [prefix, setPrefix] = useState("sayfalar");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [zipPct, setZipPct] = useState<number | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const fileRef = useRef<File | null>(null);

  const push = useCallback((kind: ToastItem["kind"], msg: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, kind, msg }]);
    window.setTimeout(
      () => setToasts((t) => t.filter((x) => x.id !== id)),
      4200
    );
  }, []);

  const totalBytes = useMemo(
    () => images.reduce((a, b) => a + b.bytes, 0),
    [images]
  );

  const fileNameFor = useCallback(
    (page: number) =>
      `${sanitizePrefix(prefix) || "sayfa"}-sayfa-${padNum(page)}.png`,
    [prefix]
  );

  const revokeAll = useCallback((list: PageImage[]) => {
    list.forEach((im) => URL.revokeObjectURL(im.url));
  }, []);

  /* ---- render akışı (sayfalar tek tek akar) ---- */
  const runRender = useCallback(
    async (file: File, sc: number, bg: boolean) => {
      setStatus("rendering");
      setErrorMsg(null);
      setLightbox(null);
      setSelected(new Set());
      setProgress({ page: 0, total: 0 });
      setImages((prev) => {
        revokeAll(prev);
        return [];
      });
      const acc: PageImage[] = [];
      try {
        const res = await renderPdfPages(
          file,
          { scale: sc, whiteBg: bg },
          (img, p, t) => {
            acc.push(img);
            setImages([...acc]);
            setProgress({ page: p, total: t });
          }
        );
        setDocInfo((d) => (d ? { ...d, pages: acc.length } : d));
        setStatus("ready");
        push(
          "success",
          `${acc.length} sayfa PNG'ye dönüştürüldü (${formatBytes(res.totalBytes)}).`
        );
        if (res.downgraded)
          push(
            "info",
            "Çok büyük sayfalar, tarayıcı tuval sınırına göre orantılı küçültüldü."
          );
      } catch (e) {
        const msg = describePdfError(e);
        if (acc.length > 0) {
          // kısmi başarı: çizilen sayfaları koru
          setDocInfo((d) => (d ? { ...d, pages: acc.length } : d));
          setStatus("ready");
          push("error", `${acc.length} sayfa işlendikten sonra durdu: ${msg}`);
        } else {
          setStatus("error");
          setErrorMsg(msg);
          push("error", "PDF işlenemedi.");
        }
      }
    },
    [push, revokeAll]
  );

  const handleFile = useCallback(
    async (file: File) => {
      if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") {
        push("error", "Yalnızca PDF dosyaları destekleniyor.");
        return;
      }
      fileRef.current = file;
      setDocInfo({ name: file.name, size: file.size, pages: 0 });
      setPrefix(defaultPrefixFromName(file.name));
      await runRender(file, scale, whiteBg);
    },
    [push, runRender, scale, whiteBg]
  );

  const reset = useCallback(() => {
    setImages((prev) => {
      revokeAll(prev);
      return [];
    });
    fileRef.current = null;
    setDocInfo(null);
    setStatus("idle");
    setErrorMsg(null);
    setSelected(new Set());
    setLightbox(null);
  }, [revokeAll]);

  const changeScale = useCallback(
    (v: number) => {
      setScale(v);
      if (fileRef.current && status !== "rendering") {
        push("info", `Ölçek ×${v} olarak uygulandı — sayfalar yeniden çiziliyor.`);
        void runRender(fileRef.current, v, whiteBg);
      }
    },
    [status, whiteBg, runRender, push]
  );

  const changeBg = useCallback(
    (v: boolean) => {
      setWhiteBg(v);
      if (fileRef.current && status !== "rendering") {
        push("info", v ? "Beyaz zemin seçildi." : "Şeffaf zemin seçildi.");
        void runRender(fileRef.current, scale, v);
      }
    },
    [status, scale, runRender, push]
  );

  /* ---- indirme ---- */
  const triggerDownload = (url: string, name: string) => {
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const downloadOne = useCallback(
    (im: PageImage) => {
      triggerDownload(im.url, fileNameFor(im.page));
      push("info", `Sayfa ${im.page} PNG olarak indirildi.`);
    },
    [fileNameFor, push]
  );

  const zipSome = useCallback(
    async (list: PageImage[], name: string) => {
      if (!list.length || zipPct !== null) return;
      setZipPct(0);
      try {
        const { default: JSZip } = await import("jszip");
        const zip = new JSZip();
        list.forEach((im) => zip.file(fileNameFor(im.page), im.blob));
        const blob = await zip.generateAsync(
          { type: "blob", compression: "STORE" },
          (m: { percent: number }) => setZipPct(Math.round(m.percent))
        );
        const url = URL.createObjectURL(blob);
        triggerDownload(url, name);
        window.setTimeout(() => URL.revokeObjectURL(url), 5000);
        push(
          "success",
          `${list.length} PNG, ${name} olarak indirildi (${formatBytes(blob.size)}).`
        );
      } catch {
        push("error", "ZIP dosyası oluşturulamadı.");
      } finally {
        setZipPct(null);
      }
    },
    [zipPct, fileNameFor, push]
  );

  const selectedImages = useMemo(
    () => images.filter((im) => selected.has(im.page)),
    [images, selected]
  );

  const zipSelected = useCallback(() => {
    if (selectedImages.length === 1) {
      downloadOne(selectedImages[0]);
      return;
    }
    void zipSome(
      selectedImages,
      `${sanitizePrefix(prefix) || "sayfalar"}-secilen.zip`
    );
  }, [selectedImages, downloadOne, zipSome, prefix]);

  /* ---- seçim ---- */
  const toggleSelect = (page: number) =>
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(page)) n.delete(page);
      else n.add(page);
      return n;
    });

  const navLightbox = useCallback(
    (dir: 1 | -1) =>
      setLightbox((i) =>
        i === null ? null : Math.min(images.length - 1, Math.max(0, i + dir))
      ),
    [images.length]
  );

  const closeLightbox = useCallback(() => setLightbox(null), []);

  /* ---- görünüm ---- */
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[1400px] flex-col px-4 pb-16 sm:px-6">
      {/* başlık çubuğu */}
      <header className="anim-rise mt-5 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-line bg-card px-5 py-4 shadow-sm">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-pine text-white shadow-sm">
          <svg viewBox="0 0 24 24" className="h-5.5 w-5.5" fill="none">
            <rect x="2.5" y="6.5" width="12" height="15" rx="2.5" stroke="currentColor" strokeWidth="2" />
            <path d="M9 2.5h10a2.5 2.5 0 0 1 2.5 2.5v10" stroke="#f4c269" strokeWidth="2" strokeLinecap="round" />
            <path d="M17.5 8.5v7M14 12h7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </span>
        <div>
          <h1 className="font-display text-[19px] font-bold leading-none text-ink">
            Sayfa <span className="text-pine">Ayırıcı</span>
          </h1>
          <p className="mt-1 font-mono text-[11px] text-ink-faint">
            PDF → PNG · her sayfa tek dosya
          </p>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {status === "ready" && (
            <span className="anim-pop rounded-lg border border-pine/30 bg-pine-tint px-3 py-1.5 font-mono text-[11.5px] font-medium text-pine-deep">
              {images.length} sayfa · {formatBytes(totalBytes)} PNG
            </span>
          )}
          <span className="flex items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-1.5 font-mono text-[11px] font-medium text-ink-soft">
            <ShieldCheck className="h-3.5 w-3.5 text-pine" />
            dosyalar cihazında kalır
          </span>
        </div>
      </header>

      <div className="mt-5 grid flex-1 items-start gap-5 lg:grid-cols-[330px_minmax(0,1fr)]">
        {/* sol sütun */}
        <div className="flex flex-col gap-4">
          <Dropzone
            busy={status === "rendering"}
            progress={progress}
            fileName={docInfo?.name}
            fileSize={docInfo?.size}
            pageCount={docInfo?.pages || undefined}
            onFile={(f) => void handleFile(f)}
            onReset={reset}
          />
          <Controls
            scale={scale}
            whiteBg={whiteBg}
            prefix={prefix}
            disabled={status === "rendering"}
            status={status}
            pageCount={images.length}
            totalBytes={totalBytes}
            selectedCount={selectedImages.length}
            zipPct={zipPct}
            onScale={changeScale}
            onBg={changeBg}
            onPrefix={setPrefix}
            onZipAll={() =>
              void zipSome(
                images,
                `${sanitizePrefix(prefix) || "sayfalar"}.zip`
              )
            }
            onZipSelected={zipSelected}
          />
        </div>

        {/* ana alan */}
        <main className="min-h-[420px]">
          {status === "idle" && <EmptyState />}

          {status === "error" && images.length === 0 && (
            <div className="anim-rise grid place-items-center rounded-2xl border border-danger/30 bg-danger-tint/50 px-6 py-16 text-center">
              <AlertTriangle className="h-8 w-8 text-danger" />
              <h3 className="mt-3 font-display text-lg font-bold text-ink">
                PDF işlenemedi
              </h3>
              <p className="mt-1.5 max-w-md font-mono text-[12px] leading-relaxed text-danger">
                {errorMsg}
              </p>
              <p className="mt-3 max-w-md text-[12.5px] text-ink-soft">
                Şifre korumalı veya hasarlı dosyalarda bu hata alınabilir. Farklı
                bir dosyayla tekrar dene.
              </p>
            </div>
          )}

          {(status === "rendering" || images.length > 0) && (
            <>
              {status === "rendering" && <ProgressBanner progress={progress} />}

              <div className="anim-rise mb-4 flex flex-wrap items-center gap-2">
                <h2 className="font-display text-[17px] font-bold text-ink">
                  {status === "rendering"
                    ? `Sayfalar hazırlanıyor… (${images.length}${progress.total ? `/${progress.total}` : ""})`
                    : `${images.length} sayfa hazır`}
                </h2>
                {images.length > 0 && (
                  <span className="rounded-full bg-ink px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-paper">
                    {formatBytes(totalBytes)}
                  </span>
                )}
                <div className="ml-auto flex gap-2">
                  <button
                    onClick={() =>
                      setSelected(new Set(images.map((im) => im.page)))
                    }
                    disabled={images.length === 0}
                    className="flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-1.5 text-[12px] font-semibold text-ink-soft transition-all hover:border-pine hover:text-pine-deep active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <CheckSquare className="h-3.5 w-3.5" />
                    Tümünü seç
                  </button>
                  <button
                    onClick={() => setSelected(new Set())}
                    disabled={selected.size === 0}
                    className="flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-1.5 text-[12px] font-semibold text-ink-soft transition-all hover:border-danger/50 hover:text-danger active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Square className="h-3.5 w-3.5" />
                    Seçimi temizle
                  </button>
                </div>
              </div>

              {images.length > 0 ? (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                  {images.map((im, i) => (
                    <PageCard
                      key={im.page}
                      pg={im}
                      index={i}
                      selected={selected.has(im.page)}
                      onToggle={() => toggleSelect(im.page)}
                      onOpen={() => setLightbox(i)}
                      onDownload={() => downloadOne(im)}
                    />
                  ))}
                  {status === "rendering" &&
                    Array.from({
                      length: Math.max(
                        1,
                        Math.min(4, (progress.total || 4) - images.length)
                      ),
                    }).map((_, k) => (
                      <div
                        key={`sk-${k}`}
                        className="overflow-hidden rounded-xl border border-line bg-card"
                      >
                        <div className="shimmer h-52" />
                        <div className="space-y-2 p-3">
                          <div className="shimmer h-3 w-2/3 rounded" />
                          <div className="shimmer h-3 w-2/5 rounded" />
                        </div>
                      </div>
                    ))}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div
                      key={i}
                      className="anim-rise overflow-hidden rounded-xl border border-line bg-card"
                      style={{ animationDelay: `${i * 55}ms` }}
                    >
                      <div className="shimmer h-52" />
                      <div className="space-y-2 p-3">
                        <div className="shimmer h-3 w-2/3 rounded" />
                        <div className="shimmer h-3 w-2/5 rounded" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {lightbox !== null && status === "ready" && (
        <Lightbox
          pages={images}
          index={lightbox}
          fileName={fileNameFor(images[lightbox]?.page ?? 1)}
          onClose={closeLightbox}
          onNav={navLightbox}
          onDownload={downloadOne}
        />
      )}

      <ToastStack toasts={toasts} onDismiss={(id) => setToasts((t) => t.filter((x) => x.id !== id))} />
    </div>
  );
}
