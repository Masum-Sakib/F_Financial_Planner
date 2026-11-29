import { formatCurrency } from "@/lib/calc";
import { FIVERR_FEES } from "@/lib/config";
import type { Inputs, ProjectBreakdown } from "@/lib/types";
import { Card, CardHeader, toneText, type Tone } from "./ui";

type Row = { label: string; value: number; tone?: Tone; bold?: boolean; minus?: boolean };

const pct = (rate: number) => `${+(rate * 100).toFixed(2)}%`;

function MiniTable({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <div className="pb-2">
      <h3 className="px-5 pt-4 text-sm font-semibold text-slate-700 dark:text-slate-300">{title}</h3>
      <table className="mt-2 w-full text-sm">
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className={r.bold ? "border-t border-slate-200 dark:border-slate-800" : ""}>
              <td className={`px-5 py-2 ${r.bold ? "font-semibold" : "text-slate-600 dark:text-slate-400"}`}>
                {r.label}
              </td>
              <td
                className={`px-5 py-2 text-right tabular-nums ${r.bold ? "font-semibold" : ""} ${toneText[r.tone ?? "neutral"]}`}
              >
                {r.minus ? `− ${formatCurrency(r.value)}` : formatCurrency(r.value)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function BreakdownTable({ inputs, project: p }: { inputs: Inputs; project: ProjectBreakdown }) {
  const buyerRows: Row[] = [
    { label: "Order value", value: p.orderValue },
    { label: `Buyer service fee (${pct(FIVERR_FEES.buyerServiceFeeRate)})`, value: p.buyerServiceFee },
    { label: "Small-order fee", value: p.smallOrderFee },
    { label: `VAT (${inputs.vatPercent}%)`, value: p.vat },
    { label: "Buyer total", value: p.buyerTotal, bold: true },
    { label: "Coordinator fee", value: p.coordinatorFee },
    { label: "Overall cost per project", value: p.overallCost, bold: true, tone: "cost" },
  ];

//   const sellerRows: Row[] = [
//     { label: "Order value", value: p.orderValue },
//     { label: `Fiverr seller fee (${pct(FIVERR_FEES.sellerFeeRate)})`, value: p.sellerFee, minus: true, tone: "cost" },
//     { label: "Earnings per project", value: p.earnings, bold: true, tone: "return" },
//     { label: "Coordinator fee", value: p.coordinatorFee, minus: true, tone: "cost" },
//     { label: "Net earnings per project", value: p.netEarnings, bold: true, tone: "return" },
//   ];
    const sellerRows: Row[] = [
    { label: "Order value", value: p.orderValue },
    { label: `Fiverr seller fee (${pct(FIVERR_FEES.sellerFeeRate)})`, value: p.sellerFee, minus: true, tone: "cost" },
    { label: "Earnings per project", value: p.earnings, bold: true, tone: "return" },
    { label: "Not returned per project", value: p.overallCost - p.earnings, tone: "cost" },
  ];


  return (
    <Card>
      <CardHeader title="Per-project breakdown" subtitle="One order, before multiplying by the number of projects" />
      <div className="grid divide-y divide-slate-200 md:grid-cols-2 md:divide-x md:divide-y-0 dark:divide-slate-800">
        <MiniTable title="What it costs" rows={buyerRows} />
        <MiniTable title="What comes back" rows={sellerRows} />
      </div>
    </Card>
  );
}