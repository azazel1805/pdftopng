import type { ReactNode } from "react";

export function StepHead({
  num,
  title,
  right,
}: {
  num: string;
  title: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="font-display text-xl font-bold leading-none text-pine">
        {num}
      </span>
      <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-soft">
        {title}
      </span>
      <span className="h-px flex-1 bg-line" />
      {right}
    </div>
  );
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
        {label}
      </span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-ink-faint">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink transition-colors placeholder:text-ink-faint/70 hover:border-line-strong focus:border-pine focus:outline-none focus:ring-2 focus:ring-pine/20 disabled:cursor-not-allowed disabled:opacity-50";

export function Toggle({
  checked,
  onChange,
  label,
  desc,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  desc?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="group flex w-full items-center gap-3 rounded-lg px-1 py-1.5 text-left transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span
        className={`relative h-[22px] w-[40px] shrink-0 rounded-full transition-colors duration-200 ${
          checked ? "bg-pine" : "bg-line-strong"
        }`}
      >
        <span
          className={`absolute top-[3px] h-4 w-4 rounded-full bg-white shadow-sm transition-all duration-200 ${
            checked ? "left-[21px]" : "left-[3px]"
          }`}
        />
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] font-medium leading-tight text-ink">
          {label}
        </span>
        {desc && (
          <span className="block text-[11px] leading-snug text-ink-faint">
            {desc}
          </span>
        )}
      </span>
    </button>
  );
}
