import { formatCurrency, formatNumber, formatPercent } from "@/lib/calc";
import type { CalcResult, Inputs } from "@/lib/types";
import { Card, toneText, type Tone } from "./ui";

export function SummaryCards({ inputs, result }: { inputs: Inputs; result: CalcResult }) {
  const all = result.allAccounts;

  const cards: { label: string; value: string; sub: string; tone: Tone }[] = [
    {
      label: "Total projects",
      value: formatNumber(result.totalProjects),
      sub: `${inputs.projectsPerAccount} × ${inputs.accounts} accounts`,
      tone: "neutral",
    },
    { label: "Overall cost", value: formatCurrency(all.overallCost), sub: "Buyer total + coordinator fees", tone: "cost" },
    { label: "Earnings", value: formatCurrency(all.earnings), sub: "Amount back after seller fee", tone: "return" },
    { label: "Not returned", value: formatCurrency(all.nonReturned), sub: "Overall cost − earnings", tone: "cost" },
  ];

  const barWidth = Math.min(100, Math.max(0, all.shareReturned * 100));

  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-5">
      {cards.map((c) => (
        <Card key={c.label} className="p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{c.label}</p>
          <p className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums xl:text-xl ${toneText[c.tone]}`}>
            {c.value}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{c.sub}</p>
        </Card>
      ))}

      <Card className="col-span-2 p-4 md:col-span-1">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Share returned
        </p>
        <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums xl:text-xl">
          {formatPercent(all.shareReturned)}
        </p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${barWidth}%` }} />
        </div>
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">of overall cost comes back</p>
      </Card>
    </div>
  );
}