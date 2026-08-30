import type { LineData, PageData } from "./pdf";
import { padNum } from "../types";
import type { Topic } from "../types";

export type SplitMode = "auto" | "page" | "single";

export interface ConvertSettings {
  subject: string;
  prefix: string;
  start: number;
  mode: SplitMode;
  /** başlık sayılması için gereken boyut çarpanı (medyana göre) */
  factor: number;
  /** başlıklar büyük harf olmak zorunda mı */
  requireCaps: boolean;
  /** gövdesi boş konular atılsın mı */
  skipEmpty: boolean;
  fileName: string;
}

const CAPS_RE =
  /^[A-ZÇĞİÖŞÜ0-9][A-ZÇĞİÖŞÜ0-9\s.,:;()'’"“”&+/•\-–—]*$/u;

const BLOCKLIST = new Set(
  [
    "DİKKAT",
    "DIKKAT",
    "NOT",
    "UYARI",
    "ÖRNEK",
    "ÖRNEKLER",
    "ÇÖZÜM",
    "ÇÖZÜMLER",
    "ETKİNLİK",
    "ETKİNLİKLER",
    "ALIŞTIRMA",
    "ALIŞTIRMALAR",
    "TEST",
    "ÖDEV",
    "HATIRLATMA",
    "BİLGİ",
    "SONUÇ",
    "TANIM",
    "KURAL",
    "KURALLAR",
    "İPUCU",
    "YORUM",
    "CEVAP",
    "CEVAPLAR",
    "SORU",
    "SORULAR",
    "SÜRE",
    "PUAN",
    "İÇİNDEKİLER",
    "İÇİNDEKİLER TABLOSU",
  ].map((s) => s.toLocaleUpperCase("tr"))
);

function median(arr: number[]): number {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function isTitleCandidate(
  l: LineData,
  medianSize: number,
  s: ConvertSettings
): boolean {
  const t = l.text.trim();
  if (t.length < 3 || t.length > 80) return false;
  if (/[.,]$/.test(t)) return false;
  if (!/[A-ZÇĞİÖŞÜ]/u.test(t)) return false;
  if (t.split(/\s+/).length > 10) return false;
  const norm = t
    .replace(/[\s.:!]+$/g, "")
    .toLocaleUpperCase("tr");
  if (BLOCKLIST.has(norm)) return false;
  if (s.requireCaps && !CAPS_RE.test(t)) return false;
  return l.size >= medianSize * s.factor - 1e-6;
}

interface Seg {
  page: number;
  line: LineData;
}

function buildBody(segs: Seg[], gapMedians: Map<number, number>): string {
  const out: string[] = [];
  for (let i = 0; i < segs.length; i++) {
    const seg = segs[i];
    const prev = i > 0 ? segs[i - 1] : null;
    if (prev) {
      if (seg.page !== prev.page) {
        out.push("");
      } else {
        const gm = gapMedians.get(seg.page) ?? seg.line.size * 1.4;
        if (seg.line.gap > gm * 1.5 && seg.line.gap > seg.line.size * 1.1)
          out.push("");
      }
    }
    out.push(" ".repeat(seg.line.indent) + seg.line.text);
  }
  while (out.length && out[0] === "") out.shift();
  while (out.length && out[out.length - 1] === "") out.pop();
  return out.join("\n");
}

function makeId(prefix: string, n: number): string {
  const p = prefix.trim().replace(/\s+/g, "-").toLowerCase() || "topic";
  return `${p}-${padNum(n)}`;
}

function titleFromFileName(name: string): string {
  return (
    name
      .replace(/\.pdf$/i, "")
      .replace(/[_-]+/g, " ")
      .trim()
      .toLocaleUpperCase("tr") || "KONU ANLATIMI"
  );
}

export function detectTopics(
  pages: PageData[],
  s: ConvertSettings
): Topic[] {
  const sizes = pages.flatMap((p) => p.lines.map((l) => l.size));
  const medianSize = median(sizes) || 10;

  const gapMedians = new Map<number, number>();
  for (const p of pages) {
    const gaps = p.lines.slice(1).map((l) => l.gap).filter((g) => g > 0);
    if (gaps.length) gapMedians.set(p.page, median(gaps));
  }

  const subject = s.subject.trim() || "konu";
  let drafts: { title: string; segs: Seg[] }[] = [];

  if (s.mode === "single") {
    const segs: Seg[] = pages.flatMap((p) =>
      p.lines.map((line) => ({ page: p.page, line }))
    );
    drafts = [{ title: titleFromFileName(s.fileName), segs }];
  } else if (s.mode === "page") {
    for (const p of pages) {
      const idx = p.lines.findIndex((l) =>
        isTitleCandidate(l, medianSize, { ...s, factor: Math.min(s.factor, 1.1) })
      );
      let title = `Sayfa ${p.page}`;
      let lines = p.lines;
      if (idx >= 0) {
        title = p.lines[idx].text.trim();
        lines = p.lines.filter((_, i) => i !== idx);
      }
      drafts.push({
        title,
        segs: lines.map((line) => ({ page: p.page, line })),
      });
    }
  } else {
    // otomatik başlık algılama
    let current: { title: string; segs: Seg[] } | null = null;
    let started = false;
    for (const p of pages) {
      for (const line of p.lines) {
        if (isTitleCandidate(line, medianSize, s)) {
          if (started || (current && current.segs.length)) {
            drafts.push(current as { title: string; segs: Seg[] });
          } else if (current && !started) {
            // ilk başlıktan önceki metin → giriş bölümü
            drafts.push(current);
          }
          current = { title: line.text.trim(), segs: [] };
          started = true;
        } else {
          if (!current) current = { title: "GİRİŞ", segs: [] };
          current.segs.push({ page: p.page, line });
        }
      }
    }
    if (current) drafts.push(current);
  }

  // başlıkları normalize et (ardışık boşlukları toparla)
  drafts = drafts.map((d) => ({
    ...d,
    title: d.title.replace(/\s+/g, " ").trim(),
  }));

  // gövdesi boş bölümleri at (örn. içindekiler sayfasından kalan başlıklar)
  const bodyText = (d: { segs: Seg[] }) => buildBody(d.segs, gapMedians);
  if (s.skipEmpty) {
    drafts = drafts.filter((d) => bodyText(d).trim().length > 0);
  }

  return drafts.map((d, i) => ({
    id: makeId(s.prefix, s.start + i),
    subject,
    title: d.title,
    body: bodyText(d),
  }));
}
