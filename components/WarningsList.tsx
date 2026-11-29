import type { Warning } from "@/lib/types";

/** Yellow inline warnings. */
export function WarningsList({ warnings }: { warnings: Warning[] }) {
  if (warnings.length === 0) return null;

  return (
    <div
      role="status"
      className="rounded-xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-500/40 dark:bg-amber-500/10"
    >
      <h2 className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden>
          <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01" />
        </svg>
        Check these
      </h2>
      <ul className="mt-2 space-y-1.5 text-sm text-amber-900 dark:text-amber-100">
        {warnings.map((w) => (
          <li key={w.id} className="flex gap-2">
            <span aria-hidden>•</span>
            <span>{w.message}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}