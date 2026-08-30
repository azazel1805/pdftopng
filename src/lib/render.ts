import type { PageImage } from "../types";

export interface RenderOptions {
  scale: number;
  whiteBg: boolean;
}

export interface RenderResult {
  totalBytes: number;
  downgraded: boolean;
}

/** Tarayıcıların tuval (canvas) boyut sınırlarına karşı güvenlik payı. */
const MAX_CANVAS_DIM = 16384;
const MAX_CANVAS_AREA = 268_000_000;

type GlobalWithWorker = typeof globalThis & { pdfjsWorker?: unknown };

/**
 * PDF'in her sayfasını tuvale çizip PNG blob'una dönüştürür.
 * Taranmış (görüntü tabanlı) PDF'ler dahil tüm dosyalarda çalışır.
 *
 * Worker stratejisi: worker dosyasına takılan `?url` / `?worker` ekleri
 * bu ortamda dönüştürülmediği için modül hataları üretiyordu. Bunun
 * yerine pdf.js'in "fake worker" kipi kullanılıyor — worker modülü
 * `globalThis.pdfjsWorker` olarak kaydedilince pdf.js ayrı bir worker
 * dosyası aramayı tamamen bırakır ve çözümleme ana iş parçacığında,
 * sayfalar arasında arayüze nefes aldırarak ilerler.
 */
export async function renderPdfPages(
  file: File,
  opts: RenderOptions,
  onPage?: (img: PageImage, page: number, total: number) => void
): Promise<RenderResult> {
  const pdfjs = await import("pdfjs-dist");
  const g = globalThis as GlobalWithWorker;
  if (!g.pdfjsWorker) {
    // @ts-expect-error -- bu alt yol için tip tanımı sağlanmıyor
    g.pdfjsWorker = await import("pdfjs-dist/build/pdf.worker.min.mjs");
  }

  const buf = await file.arrayBuffer();
  const task = pdfjs.getDocument({ data: new Uint8Array(buf) });
  const doc = await task.promise;
  const total = doc.numPages;
  let totalBytes = 0;
  let downgraded = false;

  for (let p = 1; p <= total; p++) {
    const page = await doc.getPage(p);
    const viewport = page.getViewport({ scale: opts.scale });

    // Aşırı büyük sayfaları tuval sınırına göre orantılı küçült
    let w = Math.floor(viewport.width);
    let h = Math.floor(viewport.height);
    const over = Math.max(
      w / MAX_CANVAS_DIM,
      h / MAX_CANVAS_DIM,
      Math.sqrt((w * h) / MAX_CANVAS_AREA)
    );
    if (over > 1) {
      w = Math.max(1, Math.floor(w / over));
      h = Math.max(1, Math.floor(h / over));
      downgraded = true;
    }

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { alpha: !opts.whiteBg });
    if (!ctx) throw new Error("Canvas 2D bağlamı oluşturulamadı.");

    if (opts.whiteBg) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
    }

    const params = {
      canvasContext: ctx,
      viewport,
      canvas,
    } as unknown as Parameters<typeof page.render>[0];
    await page.render(params).promise;

    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("PNG blob oluşturulamadı."))),
        "image/png"
      )
    );

    totalBytes += blob.size;
    const img: PageImage = {
      page: p,
      width: w,
      height: h,
      bytes: blob.size,
      blob,
      url: URL.createObjectURL(blob),
    };
    onPage?.(img, p, total);

    // Belleği rahatlat: bitmap'i ve sayfa kaynaklarını serbest bırak
    canvas.width = 0;
    canvas.height = 0;
    page.cleanup();
  }

  await task.destroy();
  return { totalBytes, downgraded };
}

export function describePdfError(e: unknown): string {
  const err = e as { name?: string; message?: string };
  if (err?.name === "PasswordException")
    return "Bu PDF şifre korumalı. Şifresiz bir kopya yüklemeyi dene.";
  if (err?.name === "InvalidPDFException")
    return "Dosya bozuk ya da geçerli bir PDF değil.";
  return err?.message || "Beklenmeyen bir hata oluştu.";
}
