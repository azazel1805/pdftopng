import * as pdfjs from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export interface LineData {
  /** satır metni (boşluksuz birleşik kelimeler korunur) */
  text: string;
  /** en büyük yazı tipi boyutu (punkt) */
  size: number;
  /** sola göre girinti — boşluk karakteri sayısı */
  indent: number;
  /** önceki satırla arasındaki dikey boşluk (ilk satırda 0) */
  gap: number;
}

export interface PageData {
  page: number;
  lines: LineData[];
}

export interface ExtractResult {
  pages: PageData[];
  totalChars: number;
}

interface RawItem {
  str: string;
  x: number;
  y: number;
  size: number;
  width: number;
}

interface RawLine {
  y: number;
  items: RawItem[];
}

function median(arr: number[]): number {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/**
 * PDF'i sayfa sayfa okur; her sayfayı satırlara, satırları da
 * metin + boyut + girinti + boşluk bilgisiyle çıkarır.
 */
export async function extractPdfFile(
  file: File,
  onPage?: (page: number, total: number) => void
): Promise<ExtractResult> {
  const buf = await file.arrayBuffer();
  const task = pdfjs.getDocument({ data: new Uint8Array(buf) });
  const doc = await task.promise;
  const total = doc.numPages;

  const rawPages: { page: number; lines: RawLine[] }[] = [];

  for (let p = 1; p <= total; p++) {
    onPage?.(p, total);
    const page = await doc.getPage(p);
    const content = await page.getTextContent();

    const items: RawItem[] = [];
    for (const it of content.items as Array<Record<string, unknown>>) {
      const str = it.str as string;
      if (typeof str !== "string" || str.trim().length === 0) continue;
      const tr = it.transform as number[];
      const size =
        Math.abs(tr[3]) || Math.abs(tr[0]) || (it.height as number) || 10;
      items.push({
        str,
        x: tr[4],
        y: tr[5],
        size,
        width: (it.width as number) || str.length * size * 0.5,
      });
    }

    // yukarıdan aşağıya, aynı hizada soldan sağa
    items.sort((a, b) => b.y - a.y || a.x - b.x);

    const lines: RawLine[] = [];
    for (const it of items) {
      const last = lines[lines.length - 1];
      const tol = Math.max(2.5, it.size * 0.35);
      if (last && Math.abs(last.y - it.y) <= tol) last.items.push(it);
      else lines.push({ y: it.y, items: [it] });
    }

    rawPages.push({ page: p, lines });
  }

  // belge genelinde medyan yazı boyutu → ortalama karakter genişliği
  const allSizes = rawPages.flatMap((rp) =>
    rp.lines.map((l) => Math.max(...l.items.map((i) => i.size)))
  );
  const charW = Math.max(3, median(allSizes) * 0.55);

  const pages: PageData[] = [];
  let totalChars = 0;

  for (const rp of rawPages) {
    const built: { text: string; size: number; x: number; y: number }[] = [];
    for (const rl of rp.lines) {
      const sorted = [...rl.items].sort((a, b) => a.x - b.x);
      let text = "";
      let prevEnd = -Infinity;
      let size = 0;
      let minX = Infinity;
      for (const it of sorted) {
        if (prevEnd !== -Infinity && it.x - prevEnd > it.size * 0.25)
          text += " ";
        text += it.str;
        prevEnd = it.x + it.width;
        size = Math.max(size, it.size);
        minX = Math.min(minX, it.x);
      }
      const clean = text.replace(/\s+/g, " ").trim();
      if (!clean) continue;
      built.push({ text: clean, size, x: minX, y: rl.y });
    }

    if (!built.length) {
      pages.push({ page: rp.page, lines: [] });
      continue;
    }

    // sayfa kenar boşluğu → girinti seviyesi
    const margin = Math.min(...built.map((b) => b.x));
    const pageLines: LineData[] = built.map((b, i) => {
      const level = Math.min(
        6,
        Math.max(0, Math.round((b.x - margin) / (charW * 4.2)))
      );
      const gap = i === 0 ? 0 : Math.max(0, built[i - 1].y - b.y);
      return { text: b.text, size: b.size, indent: level * 3, gap };
    });

    // sayfa numarası gibi görünen tek başına satırları at
    const filtered = pageLines.filter((l, i) => {
      const isEdge = i === 0 || i === pageLines.length - 1;
      return !(isEdge && l.indent === 0 && /^\d{1,4}[.)]?$/.test(l.text));
    });

    for (const l of filtered) totalChars += l.text.length;
    pages.push({ page: rp.page, lines: filtered });
  }

  await task.destroy();
  return { pages, totalChars };
}
