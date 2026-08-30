import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import type { PageImage } from "../types";

export interface RenderOptions {
  scale: number;
  whiteBg: boolean;
}

export interface RenderResult {
  pages: PageImage[];
  totalBytes: number;
}

/**
 * PDF'in her sayfasını tuvale çizip PNG blob'una dönüştürür.
 * Taranmış (görüntü tabanlı) PDF'ler dahil tüm dosyalarda çalışır.
 */
export async function renderPdfPages(
  file: File,
  opts: RenderOptions,
  onPage?: (page: number, total: number) => void
): Promise<RenderResult> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const buf = await file.arrayBuffer();
  const task = pdfjs.getDocument({ data: new Uint8Array(buf) });
  const doc = await task.promise;
  const total = doc.numPages;
  const out: PageImage[] = [];
  let totalBytes = 0;

  for (let p = 1; p <= total; p++) {
    onPage?.(p, total);
    const page = await doc.getPage(p);
    const viewport = page.getViewport({ scale: opts.scale });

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
        (b) => (b ? resolve(b) : reject(new Error("PNG blob oluşturulamadı."))),
        "image/png"
      )
    );

    totalBytes += blob.size;
    out.push({
      page: p,
      width: canvas.width,
      height: canvas.height,
      bytes: blob.size,
      blob,
      url: URL.createObjectURL(blob),
    });

    page.cleanup();
  }

  await task.destroy();
  return { pages: out, totalBytes };
}

export function describePdfError(e: unknown): string {
  const err = e as { name?: string; message?: string };
  if (err?.name === "PasswordException")
    return "Bu PDF şifre korumalı. Şifresiz bir kopya yüklemeyi dene.";
  if (err?.name === "InvalidPDFException")
    return "Dosya bozuk ya da geçerli bir PDF değil.";
  return err?.message || "Beklenmeyen bir hata oluştu.";
}
