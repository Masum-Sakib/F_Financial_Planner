/**
 * CSV export of the summary tables. Numbers are written as plain values
 * (no "$" or commas) so Excel and Google Sheets can calculate with them.
 */
import { roundMoney } from "./calc";
import type { CalcResult, Inputs } from "./types";

/** Wraps a value in quotes when it contains a comma, quote or line break. */
export function csvEscape(value: string | number): string {
  const s = String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: (string | number)[][]): string {
  return rows.map((row) => row.map(csvEscape).join(",")).join("\r\n");
}

export function buildSummaryCsv(inputs: Inputs, result: CalcResult, simulationSeed: number | null): string {
  const r = roundMoney;
  const p = result.perProject;
  const per = result.perAccount;
  const all = result.allAccounts;
  const rows: (string | number)[][] = [];

  if (simulationSeed !== null) {
    rows.push([`SIMULATION (seed ${simulationSeed}) - randomly generated test figures, not real orders`], []);
  }

  rows.push(
    ["Inputs"],
    ["Order value (USD)", r(inputs.orderValue)],
    ["Projects per account", inputs.projectsPerAccount],
    ["Accounts", inputs.accounts],
    ["Period (days)", inputs.periodDays],
    ["VAT (%)", inputs.vatPercent],
    ["Coordinator fee per project (USD)", r(inputs.coordinatorFee)],
    [],
    ["Per-project breakdown (USD)"],
    ["Item", "Amount"],
    ["Order value", r(p.orderValue)],
    ["Buyer service fee", r(p.buyerServiceFee)],
    ["Small-order fee", r(p.smallOrderFee)],
    ["VAT", r(p.vat)],
    ["Buyer total", r(p.buyerTotal)],
    ["Coordinator fee", r(p.coordinatorFee)],
    ["Overall cost", r(p.overallCost)],
    ["Fiverr seller fee", r(p.sellerFee)],
    ["Earnings", r(p.earnings)],
    ["Not returned", r(p.overallCost - p.earnings)],
    [],
    [`${inputs.periodDays}-day financial summary`],
    ["Metric", "Per account", "All accounts"],
    ["Projects completed", per.projects, all.projects],
    ["Order value (USD)", r(per.orderValue), r(all.orderValue)],
    ["Buyer fees (USD)", r(per.buyerFees), r(all.buyerFees)],
    ["VAT (USD)", r(per.vat), r(all.vat)],
    ["Coordinator fees (USD)", r(per.coordinatorFees), r(all.coordinatorFees)],
    ["Overall cost (USD)", r(per.overallCost), r(all.overallCost)],
    ["Earnings (USD)", r(per.earnings), r(all.earnings)],
    ["Share of outlay returned (%)", r(per.shareReturned * 100), r(all.shareReturned * 100)],
    ["Non-returned cost (USD)", r(per.nonReturned), r(all.nonReturned)]
  );

  // The BOM at the start makes Excel read the file as UTF-8.
  return "\uFEFF" + toCsv(rows);
}