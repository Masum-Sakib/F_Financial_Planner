"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatCurrency, formatNumber } from "@/lib/calc";
import {
  DEFAULT_SIM_RANGES,
  MAX_SEED,
  SIM_FIELDS,
  parseRangeForm,
  parseSeed,
  randomSeed,
  rangesFromData,
  rangesToForm,
  simulateInputs,
  type RangeErrors,
  type RangeForm,
  type SimKey,
} from "@/lib/simulate";
import { STORAGE_KEYS, readJSON, writeJSON } from "@/lib/storage";
import { btnPrimary, btnSecondary } from "../lib/buttons";
import { usePlanner } from "./PlannerProvider";
import { SimulationBanner, SimulationFrame } from "./Simulation";
import { SummaryCards } from "./SummaryCards";
import { Card, CardHeader } from "./ui";

export function Simulator() {
  const { inputs, result, simulation, startSimulation } = usePlanner();
  const [form, setForm] = useState<RangeForm>(() => rangesToForm(DEFAULT_SIM_RANGES));
  const [seedText, setSeedText] = useState("12345");
  const [errors, setErrors] = useState<RangeErrors>({});
  const [seedError, setSeedError] = useState<string | null>(null);

  // Restore the last ranges used.
  useEffect(() => {
    const saved = rangesFromData(readJSON(STORAGE_KEYS.simRanges));
    if (saved) setForm(rangesToForm(saved));
  }, []);

  // If a simulation is running, show the ranges and seed that produced it.
  useEffect(() => {
    if (simulation) {
      setForm(rangesToForm(simulation.ranges));
      setSeedText(String(simulation.seed));
    }
  }, [simulation]);

  function updateRange(key: SimKey, side: "min" | "max", value: string) {
    setForm((prev) => ({ ...prev, [key]: { ...prev[key], [side]: value } }));
  }

  function run(seed: number | null) {
    const { ranges, errors } = parseRangeForm(form);
    setErrors(errors);
    setSeedError(seed === null ? `Seed must be a whole number from 0 to ${formatNumber(MAX_SEED)}` : null);
    if (!ranges || seed === null) return;

    writeJSON(STORAGE_KEYS.simRanges, ranges);
    setSeedText(String(seed));
    startSimulation(simulateInputs(inputs, ranges, seed), { seed, ranges });
  }

  const generated = [
    ["Order value", formatCurrency(inputs.orderValue)],
    ["Projects per account", formatNumber(inputs.projectsPerAccount)],
    ["VAT", `${inputs.vatPercent}%`],
    ["Coordinator fee", formatCurrency(inputs.coordinatorFee)],
    ["Accounts", formatNumber(inputs.accounts)],
    ["Period", `${inputs.periodDays} days`],
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Scenario Simulator</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Generates random test inputs inside your ranges. Output is always labeled Simulation and never represents
          real orders.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* Ranges */}
        <Card className="self-start p-5">
          <h2 className="text-base font-semibold">Ranges</h2>
          <div className="mt-4 space-y-4">
            {SIM_FIELDS.map((f) => (
              <fieldset key={f.key}>
                <legend className="text-sm font-medium text-slate-700 dark:text-slate-300">{f.label}</legend>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {(["min", "max"] as const).map((side) => (
                    <label
                      key={side}
                      className={`flex items-center rounded-lg border bg-white focus-within:ring-2 focus-within:ring-indigo-500 dark:bg-slate-950 ${
                        errors[f.key] ? "border-red-500" : "border-slate-300 dark:border-slate-700"
                      }`}
                    >
                      <span className="pl-3 text-[11px] font-medium uppercase text-slate-400">{side}</span>
                      {f.prefix && <span className="pl-2 text-sm text-slate-500">{f.prefix}</span>}
                      <input
                        aria-label={`${f.label} ${side}`}
                        inputMode="decimal"
                        autoComplete="off"
                        value={form[f.key][side]}
                        onChange={(e) => updateRange(f.key, side, e.target.value)}
                        className="w-full min-w-0 bg-transparent px-2 py-2 text-right text-sm tabular-nums outline-none"
                      />
                      {f.suffix && <span className="pr-3 text-sm text-slate-500">{f.suffix}</span>}
                    </label>
                  ))}
                </div>
                {errors[f.key] && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors[f.key]}</p>}
              </fieldset>
            ))}

            <div>
              <label htmlFor="sim-seed" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Seed
              </label>
              <input
                id="sim-seed"
                inputMode="numeric"
                autoComplete="off"
                value={seedText}
                onChange={(e) => setSeedText(e.target.value)}
                className={`mt-1 w-full rounded-lg border bg-white px-3 py-2 text-right text-sm tabular-nums outline-none focus:ring-2 focus:ring-indigo-500 dark:bg-slate-950 ${
                  seedError ? "border-red-500" : "border-slate-300 dark:border-slate-700"
                }`}
              />
              {seedError ? (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{seedError}</p>
              ) : (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  The same seed and ranges always give the same numbers.
                </p>
              )}
            </div>
          </div>

          <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            Accounts ({inputs.accounts}) and period ({inputs.periodDays} days) stay as set in the Calculator.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" className={btnPrimary} onClick={() => run(parseSeed(seedText))}>
              Simulate
            </button>
            <button type="button" className={btnSecondary} onClick={() => run(randomSeed())}>
              New seed
            </button>
          </div>
        </Card>

        {/* Output */}
        <div className="min-w-0 space-y-6">
          <SimulationBanner />
          {simulation ? (
            <SimulationFrame>
              <div className="space-y-6">
                <Card>
                  <CardHeader title="Generated inputs" subtitle={`Seed ${simulation.seed}`} />
                  <dl className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3">
                    {generated.map(([label, value]) => (
                      <div key={label} className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/50">
                        <dt className="text-xs text-slate-500 dark:text-slate-400">{label}</dt>
                        <dd className="mt-1 text-sm font-semibold tabular-nums">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </Card>
                <SummaryCards inputs={inputs} result={result} />
                <Link
                  href="/"
                  className="inline-block text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  See the full breakdown and charts in the Calculator →
                </Link>
              </div>
            </SimulationFrame>
          ) : (
            <div className="grid h-64 place-items-center rounded-xl border-2 border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
              <div>
                <p className="font-medium">No simulation yet</p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Set your ranges and press Simulate. Your real inputs are kept safe and come back when you exit.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}