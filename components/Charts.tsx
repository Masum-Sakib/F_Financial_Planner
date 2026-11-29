"use client";

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCurrency, formatPercent } from "@/lib/calc";
import { CURRENCY } from "@/lib/config";
import type { CalcResult } from "@/lib/types";
import { Card, CardHeader } from "./ui";

/** Semantic chart colors: orange family = cost, green family = return. */
const COLORS = {
  cost: "#f97316",
  earnings: "#10b981",
  notReturned: "#fdba74",
};

/** Cost segments, darkest first. */
const SEGMENTS = [
  { key: "orderValue", label: "Order value", color: "#c2410c" },
  { key: "buyerFees", label: "Buyer fees", color: "#f97316" },
  { key: "vat", label: "VAT", color: "#fdba74" },
  { key: "coordinatorFees", label: "Coordinator fees", color: "#fb7185" },
] as const;

const compactCurrency = new Intl.NumberFormat(CURRENCY.locale, {
  style: "currency",
  currency: CURRENCY.code,
  notation: "compact",
  maximumFractionDigits: 1,
});

type TooltipItem = {
  name?: string | number;
  value?: number | string;
  color?: string;
  payload?: { color?: string };
};
type TooltipProps = { active?: boolean; payload?: TooltipItem[]; label?: string | number };

/** Custom tooltip styled with Tailwind, so it works in light and dark mode. */
function ChartTooltip({ active, payload, label }: TooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
      {label !== undefined && label !== "" && (
        <p className="mb-1 font-semibold text-slate-900 dark:text-slate-100">{label}</p>
      )}
      {payload.map((item, i) => (
        <div key={i} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
            <span className="h-2 w-2 rounded-full" style={{ background: item.payload?.color ?? item.color }} />
            {item.name}
          </span>
          <span className="font-medium tabular-nums text-slate-900 dark:text-slate-100">
            {formatCurrency(Number(item.value))}
          </span>
        </div>
      ))}
    </div>
  );
}

export function Charts({ result }: { result: CalcResult }) {
  const all = result.allAccounts;

  const compareData = [
    { name: "Overall cost", value: all.overallCost, color: COLORS.cost },
    { name: "Earnings", value: all.earnings, color: COLORS.earnings },
    { name: "Not returned", value: all.nonReturned, color: COLORS.notReturned },
  ];

  const total = all.overallCost;
  const costRow = {
    name: "Overall cost",
    orderValue: all.orderValue,
    buyerFees: all.buyerFees,
    vat: all.vat,
    coordinatorFees: all.coordinatorFees,
  };

  return (
    <Card>
      <CardHeader title="Cost vs return" subtitle="All accounts, for the full period" />
      <div className="grid gap-8 p-5 md:grid-cols-2">
        {/* Chart 1: cost compared with what comes back */}
        <div>
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Overall cost vs earnings</h3>
          {/* text color here drives axis labels via currentColor */}
          <div className="mt-3 h-64 text-slate-500 dark:text-slate-400">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={compareData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.15} />
                <XAxis dataKey="name" tick={{ fill: "currentColor", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v: number) => compactCurrency.format(v)}
                  tick={{ fill: "currentColor", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip cursor={{ fill: "currentColor", fillOpacity: 0.06 }} content={<ChartTooltip />} />
                <Bar dataKey="value" name="Amount" radius={[6, 6, 0, 0]} maxBarSize={72}>
                  {compareData.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: where the cost goes */}
        <div>
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Where the cost goes</h3>
          <div className="mt-3 h-10 overflow-hidden rounded-lg">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={[costRow]}
                margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
                barCategoryGap={0}
              >
                <XAxis type="number" hide domain={[0, total > 0 ? total : 1]} />
                <YAxis type="category" dataKey="name" hide />
                <Tooltip cursor={false} content={<ChartTooltip />} />
                {SEGMENTS.map((s) => (
                  <Bar key={s.key} dataKey={s.key} name={s.label} stackId="cost" fill={s.color} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Legend with amounts and shares */}
          <ul className="mt-5 space-y-2.5">
            {SEGMENTS.map((s) => {
              const value = all[s.key];
              return (
                <li key={s.key} className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
                    {s.label}
                  </span>
                  <span className="tabular-nums">
                    <span className="font-medium">{formatCurrency(value)}</span>
                    <span className="ml-3 inline-block w-14 text-right text-slate-500 dark:text-slate-400">
                      {formatPercent(total > 0 ? value / total : 0)}
                    </span>
                  </span>
                </li>
              );
            })}
            <li className="flex items-center justify-between gap-3 border-t border-slate-200 pt-2.5 text-sm font-semibold dark:border-slate-800">
              <span>Overall cost</span>
              <span className="tabular-nums text-orange-600 dark:text-orange-400">
                {formatCurrency(total)}
                <span className="ml-3 inline-block w-14" />
              </span>
            </li>
          </ul>
        </div>
      </div>
    </Card>
  );
}