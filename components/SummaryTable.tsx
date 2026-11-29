import { formatCurrency, formatNumber, formatPercent } from "@/lib/calc";
import type { CalcResult, Inputs, Totals } from "@/lib/types";
import { Card, CardHeader, toneText, type Tone } from "./ui";

type Row = {
  label: string;
  key: keyof Totals;
  format: "money" | "count" | "percent";
  tone?: Tone;
  bold?: boolean;
};

const ROWS: Row[] = [
  { label: "Projects completed", key: "projects", format: "count" },
  { label: "Order value", key: "orderValue", format: "money" },
  { label: "Buyer fees (service + small-order)", key: "buyerFees", format: "money" },
  { label: "VAT", key: "vat", format: "money" },
  { label: "Coordinator fees", key: "coordinatorFees", format: "money" },
  { label: "Overall cost (total outlay)", key: "overallCost", format: "money", tone: "cost", bold: true },
  { label: "Earnings (amount back)", key: "earnings", format: "money", tone: "return", bold: true },
  { label: "Share of outlay returned", key: "shareReturned", format: "percent" },
  { label: "Non-returned cost", key: "nonReturned", format: "money", tone: "cost" },
];

function show(value: number, format: Row["format"]) {
  if (format === "count") return formatNumber(value);
  if (format === "percent") return formatPercent(value);
  return formatCurrency(value);
}

export function SummaryTable({ inputs, result }: { inputs: Inputs; result: CalcResult }) {
  return (
    <Card>
      <CardHeader
        title={`${inputs.periodDays}-day financial summary`}
        subtitle={`Per account vs all ${inputs.accounts} accounts`}
      />
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
            <tr>
              <th className="px-5 py-3 text-left font-medium">Metric</th>
              <th className="px-5 py-3 text-right font-medium">Per account</th>
              <th className="px-5 py-3 text-right font-medium">All accounts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {ROWS.map((row) => (
              <tr key={row.key}>
                <td className={`px-5 py-2.5 ${row.bold ? "font-semibold" : "text-slate-600 dark:text-slate-400"}`}>
                  {row.label}
                </td>
                {[result.perAccount, result.allAccounts].map((totals, i) => (
                  <td
                    key={i}
                    className={`whitespace-nowrap px-5 py-2.5 text-right tabular-nums ${row.bold ? "font-semibold" : ""} ${toneText[row.tone ?? "neutral"]}`}
                  >
                    {show(totals[row.key], row.format)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}