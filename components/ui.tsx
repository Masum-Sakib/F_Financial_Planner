/** Small reusable building blocks so every screen looks consistent. */

/** Semantic colors: orange = cost, green = earnings/return. */
export const toneText = {
  cost: "text-orange-600 dark:text-orange-400",
  return: "text-emerald-600 dark:text-emerald-400",
  neutral: "text-slate-900 dark:text-slate-100",
} as const;

export type Tone = keyof typeof toneText;

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <section
      className={`rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 ${className}`}
    >
      {children}
    </section>
  );
}

export function CardHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
      <h2 className="text-base font-semibold">{title}</h2>
      {subtitle && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
    </div>
  );
}

/** Placeholder for tabs that arrive in later phases. */
export function ComingSoon({ title, phase, description }: { title: string; phase: number; description: string }) {
  return (
    <Card className="mx-auto max-w-xl p-8 text-center">
      <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
        Phase {phase}
      </span>
      <h1 className="mt-4 text-xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{description}</p>
    </Card>
  );
}