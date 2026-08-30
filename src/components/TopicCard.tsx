import { ArrowUp, ChevronDown, Trash2 } from "lucide-react";
import { countWords, padNum } from "../types";
import type { Topic } from "../types";

interface Props {
  topic: Topic;
  index: number;
  expanded: boolean;
  onToggle: () => void;
  onPatch: (patch: Partial<Topic>) => void;
  onDelete: () => void;
  onMergeUp: () => void;
  canMergeUp: boolean;
  delay: number;
}

export default function TopicCard({
  topic,
  index,
  expanded,
  onToggle,
  onPatch,
  onDelete,
  onMergeUp,
  canMergeUp,
  delay,
}: Props) {
  const words = countWords(topic.body);
  const chars = topic.body.length;
  const rows = Math.min(22, Math.max(6, topic.body.split("\n").length + 1));

  return (
    <article
      className={`anim-rise group rounded-xl border bg-card transition-all duration-200 ${
        expanded
          ? "border-pine/45 shadow-md shadow-pine/5"
          : "border-line hover:-translate-y-px hover:border-line-strong hover:shadow-sm"
      }`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center gap-2 px-3.5 py-3">
        <button
          onClick={onToggle}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
          aria-expanded={expanded}
        >
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-ink-faint transition-transform duration-200 ${
              expanded ? "rotate-180 text-pine" : ""
            }`}
          />
          <span className="shrink-0 rounded-md bg-pine-tint px-2 py-0.5 font-mono text-[11px] font-semibold text-pine-deep">
            {padNum(index + 1)}
          </span>
          <span className="truncate font-display text-[14.5px] font-semibold tracking-tight text-ink">
            {topic.title || "—"}
          </span>
          <span className="ml-auto hidden shrink-0 items-center gap-2 font-mono text-[10.5px] text-ink-faint sm:flex">
            <span>{words} kelime</span>
            <span className="h-3 w-px bg-line" />
            <span>{chars} krk</span>
          </span>
        </button>
        <button
          onClick={onMergeUp}
          disabled={!canMergeUp}
          title="Yukarıdaki konuyla birleştir"
          className="rounded-lg border border-transparent p-1.5 text-ink-faint transition-all hover:border-line hover:bg-surface hover:text-pine active:scale-90 disabled:cursor-not-allowed disabled:opacity-30"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
        <button
          onClick={onDelete}
          title="Konuyu sil"
          className="rounded-lg border border-transparent p-1.5 text-ink-faint transition-all hover:border-danger/30 hover:bg-danger-tint hover:text-danger active:scale-90"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {expanded && (
        <div className="anim-pop border-t border-line px-3.5 pb-4 pt-3">
          <label className="block">
            <span className="mb-1 block text-[10.5px] font-semibold uppercase tracking-[0.16em] text-ink-faint">
              Başlık · title
            </span>
            <input
              value={topic.title}
              onChange={(e) => onPatch({ title: e.target.value })}
              className="w-full rounded-lg border border-line bg-surface px-3 py-2 font-display text-sm font-semibold text-ink transition-colors focus:border-pine focus:outline-none focus:ring-2 focus:ring-pine/20"
            />
          </label>
          <label className="mt-3 block">
            <span className="mb-1 flex items-baseline justify-between text-[10.5px] font-semibold uppercase tracking-[0.16em] text-ink-faint">
              <span>Gövde · body</span>
              <span className="font-mono text-[10px] normal-case tracking-normal text-ink-faint">
                {topic.body.split("\n").length} satır
              </span>
            </span>
            <textarea
              value={topic.body}
              onChange={(e) => onPatch({ body: e.target.value })}
              rows={rows}
              spellCheck={false}
              className="scroll-slim w-full resize-y rounded-lg border border-line bg-panel/[0.03] px-3 py-2.5 font-mono text-[12px] leading-[1.6] text-ink transition-colors focus:border-pine focus:bg-white focus:outline-none focus:ring-2 focus:ring-pine/20"
            />
          </label>
          <p className="mt-2 font-mono text-[10.5px] text-ink-faint">
            id: <span className="text-pine-deep">{topic.id}</span> · subject:{" "}
            <span className="text-pine-deep">{topic.subject}</span>
          </p>
        </div>
      )}
    </article>
  );
}
