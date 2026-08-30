import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import type { ToastItem } from "../types";

export default function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}) {
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex w-[min(92vw,360px)] flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`anim-toast pointer-events-auto flex items-start gap-2.5 rounded-xl border bg-card px-3.5 py-3 shadow-lg shadow-ink/10 ${
            t.kind === "success"
              ? "border-pine/40"
              : t.kind === "error"
                ? "border-danger/40"
                : "border-ember/40"
          }`}
        >
          {t.kind === "success" && (
            <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-pine" />
          )}
          {t.kind === "error" && (
            <AlertTriangle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-danger" />
          )}
          {t.kind === "info" && (
            <Info className="mt-0.5 h-4.5 w-4.5 shrink-0 text-ember" />
          )}
          <p className="flex-1 text-[13px] font-medium leading-snug text-ink">
            {t.msg}
          </p>
          <button
            onClick={() => onDismiss(t.id)}
            className="rounded p-0.5 text-ink-faint transition-colors hover:text-ink"
            aria-label="Kapat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
