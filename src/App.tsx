import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import {
  AlertTriangle,
  FileText,
  Info,
  Plus,
  Search,
  Sparkles,
  Upload,
} from "lucide-react";
import Dropzone from "./components/Dropzone";
import TopicCard from "./components/TopicCard";
import JsonPanel from "./components/JsonPanel";
import ToastStack from "./components/Toasts";
import { Field, StepHead, Toggle, inputCls } from "./components/Controls";
import type { PageData } from "./lib/pdf";
import { detectTopics, type SplitMode } from "./lib/topics";
import {
  SAMPLE_TOPICS,
  SCHEMA_PREVIEW,
  countWords,
  formatBytes,
  padNum,
  type DocInfo,
  type ToastItem,
  type Topic,
} from "./types";

type Status = "idle" | "reading" | "ready" | "error";

function slugSubject(v: string): string {
  return (
    v
      .trim()
      .toLocaleLowerCase("tr")
      .replace(/[^a-zçğıiöşü0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "konu"
  );
}

export default function App() {
  // ---- belge durumu ----
  const [pages, setPages] = useState<PageData[] | null>(null);
  const [docInfo, setDocInfo] = useState<DocInfo | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [progress, setProgress] = useState({ page: 0, total: 0 });
  const [error, setError] = useState<string | null>(null);

  // ---- ayarlar ----
  const [subject, setSubject] = useState("turkce");
  const [prefix, setPrefix] = useState("turkce-topic");
  const [autoPrefix, setAutoPrefix] = useState(true);
  const [start, setStart] = useState(1);
  const [mode, setMode] = useState<SplitMode>("auto");
  const [factor, setFactor] = useState(1.15);
  const [requireCaps, setRequireCaps] = useState(true);
  const [skipEmpty, setSkipEmpty] = useState(true);

  // ---- çıktılar ----
  const [topics, setTopics] = useState<Topic[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);

  // ---- toast ----
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastId = useRef(1);
  const push = useCallback((kind: ToastItem["kind"], msg: string) => {
    const id = toastId.current++;
    setToasts((prev) => [...prev.slice(-3), { id, kind, msg }]);
    window.setTimeout(
      () => setToasts((prev) => prev.filter((t) => t.id !== id)),
      4000
    );
  }, []);

  const settingsKey = useMemo(
    () =>
      JSON.stringify({ subject, prefix, start, mode, factor, requireCaps, skipEmpty }),
    [subject, prefix, start, mode, factor, requireCaps, skipEmpty]
  );

  const lastKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (!pages) return;
    setTopics(
      detectTopics(pages, {
        subject,
        prefix,
        start,
        mode,
        factor,
        requireCaps,
        skipEmpty,
        fileName: docInfo?.name ?? "konu.pdf",
      })
    );
    setExpandedId(null);
    if (lastKeyRef.current !== null && lastKeyRef.current !== settingsKey) {
      push("info", "Ayarlar uygulandı — konular yeniden oluşturuldu.");
    }
    lastKeyRef.current = settingsKey;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsKey, pages]);

  // ---- PDF işleme ----
  const handleFile = useCallback(
    async (file: File) => {
      const isPdf =
        file.type === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf");
      if (!isPdf) {
        push("error", "Bu bir PDF dosyası değil — lütfen .pdf uzantılı bir dosya seç.");
        return;
      }
      setStatus("reading");
      setError(null);
      setProgress({ page: 0, total: 0 });
      try {
        const { extractPdfFile } = await import("./lib/pdf");
        const res = await extractPdfFile(file, (p, t) =>
          setProgress({ page: p, total: t })
        );
        if (res.totalChars < 40) {
          const err = new Error("notext");
          throw err;
        }
        setPages(res.pages);
        setDocInfo({
          name: file.name,
          size: file.size,
          pages: res.pages.length,
          source: "pdf",
        });
        setStatus("ready");
        push(
          "success",
          `${file.name} ayrıştırıldı — ${res.pages.length} sayfa, ${res.totalChars.toLocaleString("tr")} karakter.`
        );
      } catch (e) {
        const ex = e as { name?: string; message?: string };
        let msg = "PDF okunamadı — dosya bozuk ya da desteklenmiyor olabilir.";
        if (ex?.name === "PasswordException")
          msg = "Bu PDF şifre korumalı. Şifresi kaldırılmış bir kopyasını yükleyin.";
        else if (ex?.message === "notext")
          msg =
            "PDF'te seçilebilir metin katmanı bulunamadı. Dosya büyük olasılıkla taranmış görüntü — OCR uygulanmış bir kopya gerekir.";
        setStatus("error");
        setError(msg);
        push("error", "PDF işlenemedi.");
      }
    },
    [push]
  );

  const reset = useCallback(() => {
    setPages(null);
    setTopics([]);
    setDocInfo(null);
    setStatus("idle");
    setError(null);
    setExpandedId(null);
    setQuery("");
    lastKeyRef.current = null;
  }, []);

  const loadSample = useCallback(() => {
    setPages(null);
    setTopics(SAMPLE_TOPICS);
    setDocInfo({
      name: "ornek-turkce-konular.pdf",
      size: 152 * 1024,
      pages: 2,
      source: "sample",
    });
    setStatus("ready");
    setExpandedId(null);
    push("success", "Örnek veri yüklendi — hedef formatı birebir inceleyebilirsin.");
  }, [push]);

  // ---- konu düzenleme ----
  const patchTopic = (i: number, patch: Partial<Topic>) =>
    setTopics((prev) => prev.map((t, idx) => (idx === i ? { ...t, ...patch } : t)));

  const deleteTopic = (i: number) => {
    const t = topics[i];
    setTopics((prev) => prev.filter((_, idx) => idx !== i));
    push("info", `"${t.title}" silindi.`);
  };

  const mergeUp = (i: number) => {
    if (i === 0) return;
    const upper = topics[i - 1];
    const lower = topics[i];
    const body = [upper.body, lower.body].filter((b) => b.trim()).join("\n\n");
    setTopics((prev) =>
      prev
        .map((t, idx) => (idx === i - 1 ? { ...t, body } : t))
        .filter((_, idx) => idx !== i)
    );
    push("info", `"${lower.title}" → "${upper.title}" ile birleştirildi.`);
  };

  const addTopic = () => {
    const p = (prefix.trim() || "topic").replace(/\s+/g, "-").toLowerCase();
    const id = `${p}-${padNum(start + topics.length)}`;
    setTopics((prev) => [
      ...prev,
      { id, subject: subject.trim() || "konu", title: "YENİ KONU", body: "" },
    ]);
    setExpandedId(id);
    push("success", "Yeni konu eklendi — başlığı ve gövdeyi düzenleyebilirsin.");
  };

  // ---- JSON ----
  const json = useMemo(
    () => (topics.length ? JSON.stringify(topics, null, 2) : ""),
    [topics]
  );
  const sizeLabel = useMemo(
    () => formatBytes(new TextEncoder().encode(json).length),
    [json]
  );

  const doCopy = useCallback(async () => {
    if (!json) return;
    const ok = () => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
      push("success", `JSON panoya kopyalandı (${sizeLabel}).`);
    };
    try {
      await navigator.clipboard.writeText(json);
      ok();
    } catch {
      const ta = document.createElement("textarea");
      ta.value = json;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        ok();
      } catch {
        push("error", "Kopyalanamadı — metni panelden elle seçebilirsin.");
      } finally {
        ta.remove();
      }
    }
  }, [json, sizeLabel, push]);

  const doDownload = useCallback(() => {
    if (!json) return;
    const name = (docInfo?.name ?? "konular").replace(/\.pdf$/i, "") + ".json";
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    push("success", `İndirme başladı: ${name}`);
  }, [json, docInfo, push]);

  // ---- istatistik & filtre ----
  const totalWords = useMemo(
    () => topics.reduce((a, t) => a + countWords(t.title) + countWords(t.body), 0),
    [topics]
  );
  const totalChars = useMemo(
    () => topics.reduce((a, t) => a + t.body.length, 0),
    [topics]
  );
  const visible = useMemo(() => {
    const q = query.trim().toLocaleLowerCase("tr");
    return topics
      .map((t, i) => ({ t, i }))
      .filter(({ t }) => !q || t.title.toLocaleLowerCase("tr").includes(q));
  }, [topics, query]);

  const busy = status === "reading";

  const onSubjectChange = (v: string) => {
    setSubject(v);
    if (autoPrefix) setPrefix(`${slugSubject(v)}-topic`);
  };

  return (
    <div className="relative min-h-screen">
      {/* ambient katman */}
      <div
        aria-hidden
        className="anim-drift pointer-events-none fixed -right-28 -top-44 z-0 select-none font-mono text-[24rem] font-semibold leading-none text-ink/[0.035]"
        style={{ "--rot": "8deg" } as CSSProperties}
      >
        {"{ }"}
      </div>
      <div
        aria-hidden
        className="anim-drift pointer-events-none fixed -bottom-52 -left-32 z-0 select-none font-mono text-[22rem] font-semibold leading-none text-ink/[0.03]"
        style={{ "--rot": "-7deg", animationDelay: "-8s" } as CSSProperties}
      >
        {"[ ]"}
      </div>

      {/* üst çubuk */}
      <header className="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1500px] items-center gap-3 px-4 lg:px-6">
          <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0" aria-hidden>
            <rect width="40" height="40" rx="11" fill="#0E7B62" />
            <text
              x="19"
              y="26"
              textAnchor="middle"
              fontFamily="'IBM Plex Mono', monospace"
              fontWeight="700"
              fontSize="15"
              fill="#F1F4F0"
            >
              {"{ }"}
            </text>
            <rect x="24" y="28" width="10" height="4" rx="2" fill="#E8A33D" />
          </svg>
          <div className="leading-tight">
            <p className="font-display text-[17px] font-bold tracking-tight text-ink">
              PDF→JSON
            </p>
            <p className="text-[9.5px] font-semibold uppercase tracking-[0.28em] text-ink-faint">
              Konu Dönüştürücü
            </p>
          </div>

          <div className="ml-auto flex items-center gap-2">
            {docInfo && (
              <span className="anim-pop hidden items-center gap-2 rounded-full border border-line bg-card py-1.5 pl-2.5 pr-3 sm:flex">
                {docInfo.source === "sample" ? (
                  <Sparkles className="h-3.5 w-3.5 text-ember" />
                ) : (
                  <FileText className="h-3.5 w-3.5 text-pine" />
                )}
                <span className="max-w-[190px] truncate text-[12px] font-medium text-ink">
                  {docInfo.name}
                </span>
                <span className="font-mono text-[10.5px] text-ink-faint">
                  {docInfo.pages} sf
                </span>
              </span>
            )}
            {status !== "idle" && (
              <button
                onClick={reset}
                className="flex items-center gap-1.5 rounded-lg border border-line bg-card px-3 py-2 text-[12.5px] font-semibold text-ink-soft transition-all hover:border-pine/50 hover:text-pine active:scale-[0.97]"
              >
                <Upload className="h-3.5 w-3.5" />
                Yeni dosya
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid max-w-[1500px] items-start gap-5 px-4 py-6 lg:grid-cols-12 lg:px-6">
        {/* SOL: dosya + ayarlar + özet */}
        <div className="space-y-5 lg:col-span-3">
          <section className="anim-rise rounded-2xl border border-line bg-card p-4 shadow-sm">
            <StepHead num="01" title="Dosya" />
            <Dropzone
              busy={busy}
              progress={progress}
              fileName={docInfo?.source === "pdf" ? docInfo.name : undefined}
              fileSize={docInfo?.size}
              pageCount={docInfo?.pages}
              onFile={handleFile}
              onReset={reset}
            />
            {status === "error" && error && (
              <div className="anim-pop mt-3 flex gap-2.5 rounded-xl border border-danger/30 bg-danger-tint p-3">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                <p className="text-[12.5px] leading-snug text-ink">{error}</p>
              </div>
            )}
            <button
              onClick={loadSample}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-ember/50 bg-ember-tint/40 px-3 py-2 text-[12.5px] font-semibold text-ember-deep transition-all hover:bg-ember-tint active:scale-[0.98]"
            >
              <Sparkles className="h-4 w-4" />
              Örnek çıktıyı yükle
            </button>
          </section>

          <section
            className="anim-rise rounded-2xl border border-line bg-card p-4 shadow-sm"
            style={{ animationDelay: "70ms" }}
          >
            <StepHead num="02" title="Ayarlar" />
            <div className="space-y-3.5">
              <div className="grid grid-cols-2 gap-2.5">
                <Field label="Ders / subject">
                  <input
                    className={inputCls}
                    value={subject}
                    disabled={busy}
                    onChange={(e) => onSubjectChange(e.target.value)}
                    placeholder="turkce"
                  />
                </Field>
                <Field label="Başlangıç no">
                  <input
                    type="number"
                    min={1}
                    className={inputCls}
                    value={start}
                    disabled={busy}
                    onChange={(e) =>
                      setStart(Math.max(1, Number(e.target.value) || 1))
                    }
                  />
                </Field>
              </div>
              <Field label="ID öneki" hint={`Örnek id: ${prefix || "topic"}-${padNum(start)}`}>
                <input
                  className={inputCls}
                  value={prefix}
                  disabled={busy || autoPrefix}
                  onChange={(e) => setPrefix(e.target.value)}
                  placeholder="turkce-topic"
                />
              </Field>
              <Toggle
                checked={autoPrefix}
                onChange={setAutoPrefix}
                label="Öneki subject'ten üret"
                desc="subject değişince id öneki otomatik güncellenir"
                disabled={busy}
              />
              <Field label="Bölme modu">
                <select
                  className={inputCls}
                  value={mode}
                  disabled={busy}
                  onChange={(e) => setMode(e.target.value as SplitMode)}
                >
                  <option value="auto">Otomatik — büyük başlıkları algıla</option>
                  <option value="page">Her sayfaya bir konu</option>
                  <option value="single">Tek konu (tüm belge)</option>
                </select>
              </Field>
              <Field
                label={`Başlık boyut eşiği · ×${factor.toFixed(2)}`}
                hint="Bir satırın başlık sayılması için gereken yazı boyutu (medyana oranla)"
              >
                <input
                  type="range"
                  min={1}
                  max={1.5}
                  step={0.01}
                  value={factor}
                  disabled={busy}
                  onChange={(e) => setFactor(Number(e.target.value))}
                  className="w-full"
                />
              </Field>
              <div className="space-y-1 border-t border-line pt-2.5">
                <Toggle
                  checked={requireCaps}
                  onChange={setRequireCaps}
                  label="Büyük harf şartı"
                  desc="Yalnızca BÜYÜK HARFLİ satırlar başlık sayılır"
                  disabled={busy}
                />
                <Toggle
                  checked={skipEmpty}
                  onChange={setSkipEmpty}
                  label="Boş gövdeli konuları atla"
                  desc="İçindekiler sayfasından kalan kuru başlıkları temizler"
                  disabled={busy}
                />
              </div>
            </div>
          </section>

          <section
            className="anim-rise rounded-2xl border border-line bg-card p-4 shadow-sm"
            style={{ animationDelay: "140ms" }}
          >
            <StepHead num="03" title="Özet" />
            <div className="grid grid-cols-2 gap-3">
              {[
                { v: topics.length, l: "Konu" },
                { v: docInfo?.pages ?? 0, l: "Sayfa" },
                { v: totalWords.toLocaleString("tr"), l: "Kelime" },
                { v: totalChars.toLocaleString("tr"), l: "Karakter" },
              ].map((s) => (
                <div
                  key={s.l}
                  className="rounded-xl border border-line bg-surface px-3 py-2.5"
                >
                  <p className="font-display text-[22px] font-bold leading-none text-ink">
                    {s.v}
                  </p>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-faint">
                    {s.l}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-3.5 flex gap-2 text-[11px] leading-snug text-ink-faint">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pine" />
              Tüm işlem tarayıcında yapılır; PDF'in hiçbir sunucuya gönderilmez.
            </p>
          </section>
        </div>

        {/* ORTA: konular */}
        <div className="min-w-0 lg:col-span-5">
          <div className="anim-rise flex flex-wrap items-center gap-2.5" style={{ animationDelay: "90ms" }}>
            <h2 className="font-display text-[22px] font-bold tracking-tight text-ink">
              Konular
            </h2>
            {topics.length > 0 && (
              <span className="rounded-full bg-pine px-2.5 py-0.5 font-mono text-[11.5px] font-semibold text-white">
                {topics.length}
              </span>
            )}
            {topics.length > 0 && (
              <div className="relative ml-auto">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-faint" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Başlıkta ara…"
                  className="w-40 rounded-lg border border-line bg-card py-1.5 pl-8 pr-2.5 text-[12.5px] transition-all placeholder:text-ink-faint/70 focus:w-48 focus:border-pine focus:outline-none focus:ring-2 focus:ring-pine/20 sm:w-44"
                />
              </div>
            )}
            <button
              onClick={addTopic}
              className={`flex items-center gap-1.5 rounded-lg bg-ink px-3 py-1.5 text-[12.5px] font-semibold text-paper transition-all hover:bg-pine-deep active:scale-[0.96] ${topics.length === 0 ? "ml-auto" : ""}`}
            >
              <Plus className="h-3.5 w-3.5" />
              Konu ekle
            </button>
          </div>

          {pages && topics.length === 0 && !busy && (
            <div className="anim-pop mt-4 flex gap-2.5 rounded-xl border border-ember/35 bg-ember-tint p-3.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-ember-deep" />
              <p className="text-[12.5px] leading-snug text-ink">
                Konu listesi boş — ya otomatik modda başlık algılanamadı ya da
                tüm konular silindi. <strong>Bölme modu</strong>nu "Her sayfaya
                bir konu" yapmayı, başlık boyut eşiğini düşürmeyi veya "Konu
                ekle" ile elle oluşturmayı dene.
              </p>
            </div>
          )}

          {topics.length === 0 ? (
            <div className="anim-rise mt-6" style={{ animationDelay: "160ms" }}>
              <h1 className="font-display text-[clamp(1.9rem,3.4vw,2.7rem)] font-bold leading-[1.06] tracking-tight text-ink">
                PDF'i bırak,
                <br />
                konular{" "}
                <span className="relative inline-block text-pine">
                  JSON
                  <svg
                    viewBox="0 0 120 10"
                    className="absolute -bottom-1.5 left-0 w-full"
                    aria-hidden
                  >
                    <path
                      d="M3 7 C 30 2, 90 2, 117 6"
                      fill="none"
                      stroke="#D97E0F"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>{" "}
                olarak aksın.
              </h1>
              <p className="mt-4 max-w-md text-[14px] leading-relaxed text-ink-soft">
                Konu anlatımı PDF'lerini birebir hedef şemana dönüştürür: her
                konu için <code className="rounded bg-pine-tint px-1 py-0.5 font-mono text-[12px] text-pine-deep">id</code>,{" "}
                <code className="rounded bg-pine-tint px-1 py-0.5 font-mono text-[12px] text-pine-deep">subject</code>,{" "}
                <code className="rounded bg-pine-tint px-1 py-0.5 font-mono text-[12px] text-pine-deep">title</code>{" "}
                ve satır düzeni korunmuş{" "}
                <code className="rounded bg-pine-tint px-1 py-0.5 font-mono text-[12px] text-pine-deep">body</code>.
              </p>

              <ol className="mt-7 space-y-5">
                {[
                  {
                    n: "1",
                    t: "PDF'i yükle",
                    d: "Sürükle-bırak ya da dosya seç. Metin katmanı pdf.js ile sayfa sayfa okunur; girintiler, satır araları ve punto farkları ölçülür.",
                  },
                  {
                    n: "2",
                    t: "Konulara ayrılır",
                    d: "Büyük puntolu BÜYÜK HARFLİ satırlar başlık kabul edilir (ör. SÖZCÜKTE ANLAM 1). Her başlık, kendinden sonraki gövdeyle eşleşir.",
                  },
                  {
                    n: "3",
                    t: "Düzenle ve indir",
                    d: "Başlık ve gövdeleri kartlardan düzelt, konuları birleştir ya da sil; JSON'u kopyala veya .json olarak indir.",
                  },
                ].map((s, i) => (
                  <li
                    key={s.n}
                    className="anim-rise flex gap-4"
                    style={{ animationDelay: `${260 + i * 110}ms` }}
                  >
                    <span className="font-display text-[34px] font-bold leading-none text-pine/25">
                      {s.n}
                    </span>
                    <div className="border-l-2 border-line pl-4">
                      <p className="font-display text-[15px] font-semibold text-ink">
                        {s.t}
                      </p>
                      <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">
                        {s.d}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>

              <button
                onClick={loadSample}
                className="anim-rise mt-8 flex items-center gap-2 rounded-xl bg-pine px-5 py-3 text-[13.5px] font-semibold text-white shadow-md shadow-pine/25 transition-all hover:bg-pine-deep hover:shadow-lg active:scale-[0.97]"
                style={{ animationDelay: "620ms" }}
              >
                <Sparkles className="h-4 w-4" />
                Örnek çıktıyı incele
              </button>
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              {visible.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line-strong px-4 py-8 text-center text-[13px] text-ink-faint">
                  "{query}" ile eşleşen başlık yok.
                </p>
              ) : (
                visible.map(({ t, i }, vi) => (
                  <TopicCard
                    key={`${t.id}-${i}`}
                    topic={t}
                    index={i}
                    expanded={expandedId === t.id}
                    onToggle={() =>
                      setExpandedId((cur) => (cur === t.id ? null : t.id))
                    }
                    onPatch={(p) => patchTopic(i, p)}
                    onDelete={() => deleteTopic(i)}
                    onMergeUp={() => mergeUp(i)}
                    canMergeUp={i > 0}
                    delay={Math.min(vi, 8) * 45}
                  />
                ))
              )}
              <p className="px-1 pt-1 font-mono text-[10.5px] text-ink-faint">
                {query
                  ? `${visible.length} / ${topics.length} konu gösteriliyor`
                  : `${topics.length} konu · değişiklikler JSON çıktısına anında yansır`}
              </p>
            </div>
          )}
        </div>

        {/* SAĞ: JSON */}
        <div className="h-[72vh] min-h-[440px] lg:col-span-4 lg:sticky lg:top-[76px] lg:h-[calc(100vh-100px)]">
          <JsonPanel
            json={json}
            sizeLabel={sizeLabel}
            count={topics.length}
            hasTopics={topics.length > 0}
            copied={copied}
            placeholder={SCHEMA_PREVIEW}
            onCopy={doCopy}
            onDownload={doDownload}
          />
        </div>
      </main>

      <footer className="relative z-10 border-t border-line/70">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-2 px-4 py-5 font-mono text-[10.5px] text-ink-faint lg:px-6">
          <span>PDF → JSON Konu Dönüştürücü</span>
          <span>pdf.js ile tarayıcı içi işleme · veri cihazından çıkmaz</span>
        </div>
      </footer>

      <ToastStack toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
    </div>
  );
}
