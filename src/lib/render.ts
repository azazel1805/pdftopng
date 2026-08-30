import PdfWorkerCtor from "pdfjs-dist/build/pdf.worker.min.mjs?worker";
import type { PageImage } from "../types";

export interface RenderOptions {
  scale: number;
  whiteBg: boolean;
}

/** Tarayıcı tuval güvenlik sınırı (piksel) — aşan sayfalar orantılı küçültülür. */
const MAX_DIM = 14000;

/**
 * PDF'in her sayfasını tuvale çizip PNG blob'una dönüştürür.
 * Taranmış (görüntü tabanlı) PDF'ler dahil tüm dosyalarda çalışır.
 * Her sayfa biter bitmez `onPageReady` çağrılır → arayüz sayfaları
 * tek tek, canlı olarak gösterebilir.
 */
export async function renderPdfPages(
  file: File,
  opts: RenderOptions,
  onPageReady: (img: PageImage, page: number, total: number) => void
): Promise<{ totalBytes: number; downgraded: boolean }> {
  const pdfjs = await import("pdfjs-dist");
  if (!pdfjs.GlobalWorkerOptions.workerPort) {
    pdfjs.GlobalWorkerOptions.workerPort = new PdfWorkerCtor();
  }

  const buf = await file.arrayBuffer();
  const task = pdfjs.getDocument({ data: new Uint8Array(buf) });
  const doc = await task.promise;
  const total = doc.numPages;

  let totalBytes = 0;
  let downgraded = false;

  try {
    for (let p = 1; p <= total; p++) {
      const page = await doc.getPage(p);
      const base = page.getViewport({ scale: 1 });

      // devasa sayfalar tuval sınırına takılmasın diye ölçeği kıs
      let scale = opts.scale;
      const maxSide = Math.max(base.width, base.height);
      if (maxSide * scale > MAX_DIM) {
        scale = Math.max(0.4, MAX_DIM / maxSide);
        downgraded = true;
      }
      const viewport =
        scale === opts.scale ? base : page.getViewport({ scale });

      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext("2d", { alpha: !opts.whiteBg });
      if (!ctx) throw new Error("Canvas 2D bağlamı oluşturulamadı.");

      if (opts.whiteBg) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      const params = {
        canvasContext: ctx,
        viewport,
        canvas,
      } as unknown as Parameters<typeof page.render>[0];
      await page.render(params).promise;

      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (b) =>
            b ? resolve(b) : reject(new Error("PNG blob oluşturulamadı.")),
          "image/png"
        )
      );

      totalBytes += blob.size;
      const img: PageImage = {
        page: p,
        width: canvas.width,
        height: canvas.height,
        bytes: blob.size,
        blob,
        url: URL.createObjectURL(blob),
      };

      // bitmap'i serbest bırak
      canvas.width = 0;
      canvas.height = 0;
      try {
        page.cleanup();
      } catch {
        /* yok say */
      }

      onPageReady(img, p, total);
    }
  } finally {
    try {
      await task.destroy();
    } catch {
      /* yok say */
    }
  }

  return { totalBytes, downgraded };
}

export function describePdfError(e: unknown): string {
  const err = e as { name?: string; message?: string };
  if (err?.name === "PasswordException")
    return "Bu PDF şifre korumalı. Şifresiz bir kopya yüklemeyi dene.";
  if (err?.name === "InvalidPDFException")
    return "Dosya bozuk ya da geçerli bir PDF değil.";
  if (err?.name === "UnknownErrorException")
    return "PDF işlenirken beklenmeyen bir hata oluştu. Dosya çok büyük olabilir — daha küçük bir dosya dene.";
  return err?.message || "Beklenmeyen bir hata oluştu.";
}
