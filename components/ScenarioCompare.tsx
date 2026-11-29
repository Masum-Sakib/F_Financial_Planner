"use client";

import { useEffect, useState } from "react";
import { calculate, formatCurrency, formatNumber, formatPercent } from "@/lib/calc";
import {
  SCENARIO_SLOTS,
  parseScenarios,
  removeScenario,
  saveScenario,
  type ScenarioId,
  type ScenarioMap,
} from "@/lib/scenarios";
import { STORAGE_KEYS, readJSON, writeJSON } from "@/lib/storage";
import type { CalcResult, Inputs } from "@/lib/types";
import { btnDanger, btnPrimary, btnSecondary } from "../lib/buttons";
import { usePlanner } from "./PlannerProvider";
import { SimulationBadge } from "./Simulation";
import { Card, CardHeader, toneText, type Tone } from "./ui";

const dateFormatter = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

type Column = { id: string; label: string; inputs: Inputs; result: CalcResult; isSimulation?: boolean };
type CompareRow = { label: string; get: (c: Column) => string; tone?: Tone; bold?: boolean };

const INPUT_ROWS: CompareRow[] = [
  { label: "Order value", get: (c) => formatCurrency(c.inputs.orderValue) },
  { label: "Projects per account", get: (c) => formatNumber(c.inputs.projectsPerAccount) },
  { label: "Accounts", get: (c) => formatNumber(c.inputs.accounts) },
  { label: "Period", get: (c) => `${c.inputs.periodDays} days` },
  { label: "VAT", get: (c) => `${c.inputs.vatPercent}%` },
  { label: "Coordinator fee", get: (c) => formatCurrency(c.inputs.coordinatorFee) },
];

const RESULT_ROWS: CompareRow[] = [
  { label: "Total projects", get: (c) => formatNumber(c.result.totalProjects) },
  { label: "Overall cost", get: (c) => formatCurrency(c.result.allAccounts.overallCost), tone: "cost", bold: true },
  { label: "Earnings", get: (c) => formatCurrency(c.result.allAccounts.earnings), tone: "return", bold: true },
  { label: "Share returned", get: (c) => formatPercent(c.result.allAccounts.shareReturned) },
  { label: "Non-returned cost", get: (c) => formatCurrency(c.result.allAccounts.nonReturned), tone: "cost" },
];

export function ScenarioCompare() {
  const { inputs, result, simulation, loadInputs } = usePlanner();
  const [scenarios, setScenarios] = useState<ScenarioMap>({});
  const [message, setMessage] = useState<string | null>(null);

  // Load saved scenarios once.
  useEffect(() => {
    setScenarios(parseScenarios(readJSON(STORAGE_KEYS.scenarios)));
  }, []);

  function update(next: ScenarioMap, successMessage: string) {
    setScenarios(next);
    const saved = writeJSON(STORAGE_KEYS.scenarios, next);
    setMessage(saved ? successMessage : "This browser blocked saving, so scenarios will be lost when you refresh.");
  }

  function handleSave(id: ScenarioId, label: string) {
    if (simulation) return; // only real inputs can be saved
    if (scenarios[id] && !window.confirm(`Replace the saved ${label} scenario?`)) return;
    update(saveScenario(scenarios, id, inputs), `Saved current inputs as ${label}.`);
  }

  function handleLoad(id: ScenarioId, label: string) {
    const saved = scenarios[id];
    if (!saved) return;
    loadInputs(saved.inputs);
    setMessage(`${label} loaded into the Calculator.`);
  }

  function handleClear(id: ScenarioId, label: string) {
    if (!window.confirm(`Delete the ${label} scenario?`)) return;
    update(removeScenario(scenarios, id), `${label} cleared.`);
  }

  const columns: Column[] = [
    { id: "current", label: "Current", inputs, result, isSimulation: !!simulation },
    ...SCENARIO_SLOTS.flatMap((slot) => {
      const saved = scenarios[slot.id];
      return saved ? [{ id: slot.id, label: slot.label, inputs: saved.inputs, result: calculate(saved.inputs) }] : [];
    }),
  ];

  const stickyCell = "sticky left-0 z-10 bg-white dark:bg-slate-900";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Scenarios</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Save the Calculator&apos;s current inputs into a slot, then compare them side by side.
        </p>
      </div>

      {simulation && (
        <p className="rounded-xl border-2 border-dashed border-violet-400 bg-violet-50 p-4 text-sm text-violet-900 dark:border-violet-500/60 dark:bg-violet-500/10 dark:text-violet-100">
          A simulation is active. Scenarios can only be saved from real inputs, so exit the simulation first.
        </p>
      )}

      {/* Slot cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {SCENARIO_SLOTS.map((slot) => {
          const saved = scenarios[slot.id];
                    const earnings = saved ? calculate(saved.inputs).allAccounts.earnings : null;
          return (
            <Card key={slot.id} className="flex flex-col p-5">
              <h2 className="font-semibold">{slot.label}</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {saved
                  ? saved.savedAt
                    ? `Saved ${dateFormatter.format(new Date(saved.savedAt))}`
                    : "Saved"
                  : "Empty slot"}
              </p>
            {earnings !== null && (
                <p className="mt-3 text-sm">
                  Earnings{" "}
                  <span className={`font-semibold tabular-nums ${toneText.return}`}>{formatCurrency(earnings)}</span>
                </p>
              )}
              <div className="mt-auto flex flex-wrap gap-2 pt-4">
                <button
                  type="button"
                  className={btnPrimary}
                  disabled={!!simulation}
                  onClick={() => handleSave(slot.id, slot.label)}
                >
                  {saved ? "Overwrite" : "Save current"}
                </button>
                <button
                  type="button"
                  className={btnSecondary}
                  disabled={!saved}
                  onClick={() => handleLoad(slot.id, slot.label)}
                >
                  Load
                </button>
                <button
                  type="button"
                  className={btnDanger}
                  disabled={!saved}
                  onClick={() => handleClear(slot.id, slot.label)}
                >
                  Clear
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      {message && (
        <p role="status" className="text-sm text-slate-600 dark:text-slate-400">
          {message}
        </p>
      )}

      {/* Comparison table */}
      <Card>
        <CardHeader
          title="Side-by-side comparison"
          subtitle={columns.length === 1 ? "Save a scenario to compare it with your current inputs." : "Totals for all accounts"}
        />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <tr className="border-b border-slate-200 dark:border-slate-800">
                <th className={`${stickyCell} px-5 py-3 text-left font-medium`}>Metric</th>
                {columns.map((c) => (
                  <th key={c.id} className="whitespace-nowrap px-5 py-3 text-right font-medium">
                    <span className={c.id === "current" ? "text-indigo-600 dark:text-indigo-400" : ""}>{c.label}</span>
                    {c.isSimulation && (
                      <span className="ml-2 align-middle">
                        <SimulationBadge />
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                { title: "Inputs", rows: INPUT_ROWS },
                { title: "Results", rows: RESULT_ROWS },
              ].map((section) => (
                <SectionRows key={section.title} title={section.title} rows={section.rows} columns={columns} stickyCell={stickyCell} />
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function SectionRows({
  title,
  rows,
  columns,
  stickyCell,
}: {
  title: string;
  rows: CompareRow[];
  columns: Column[];
  stickyCell: string;
}) {
  return (
    <>
      <tr>
        <th
          colSpan={columns.length + 1}
          className="bg-slate-50 px-5 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400"
        >
          {title}
        </th>
      </tr>
      {rows.map((row) => (
        <tr key={row.label} className="border-b border-slate-100 last:border-0 dark:border-slate-800">
          <td className={`${stickyCell} whitespace-nowrap px-5 py-2.5 ${row.bold ? "font-semibold" : "text-slate-600 dark:text-slate-400"}`}>
            {row.label}
          </td>
          {columns.map((c) => (
            <td
              key={c.id}
              className={`whitespace-nowrap px-5 py-2.5 text-right tabular-nums ${row.bold ? "font-semibold" : ""} ${toneText[row.tone ?? "neutral"]}`}
            >
              {row.get(c)}
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}