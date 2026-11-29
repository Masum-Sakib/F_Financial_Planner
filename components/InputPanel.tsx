"use client";

import { useEffect, useState } from "react";
import { formatCurrency, inputsToForm, validateInputs } from "@/lib/calc";
import { FEE_NOTE, FIVERR_FEES, INPUT_FIELDS } from "@/lib/config";
import type { InputErrors, InputForm, InputKey } from "@/lib/types";
import { btnSecondary } from "../lib/buttons";
import { usePlanner } from "./PlannerProvider";
import { Card } from "./ui";

const pct = (rate: number) => `${+(rate * 100).toFixed(2)}%`;

export function InputPanel() {
  const { inputs, setInputs, resetInputs, revision, simulation, exitSimulation } = usePlanner();
  const [form, setForm] = useState<InputForm>(() => inputsToForm(inputs));
  const [errors, setErrors] = useState<InputErrors>({});
  const [open, setOpen] = useState(false); // mobile only
  const locked = simulation !== null;

  // Refresh the boxes when inputs are replaced from outside (reset, scenario, simulation).
  useEffect(() => {
    setForm(inputsToForm(inputs));
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revision]);

  function handleChange(key: InputKey, text: string) {
    if (locked) return;
    const next = { ...form, [key]: text };
    setForm(next);
    const { values, errors } = validateInputs(next);
    setErrors(errors);
    if (values) setInputs(values); // results update only with valid numbers
  }

  const hasErrors = Object.keys(errors).length > 0;

  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <Card className="p-5">
        {/* Mobile header: summary + toggle */}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex w-full items-center justify-between text-left lg:hidden"
        >
          <div>
            <p className="text-sm font-semibold">Inputs</p>
            <p className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {formatCurrency(inputs.orderValue)} · {inputs.projectsPerAccount} × {inputs.accounts} accounts ·{" "}
              {inputs.periodDays} days
            </p>
          </div>
          <span className="text-sm font-medium text-indigo-600 dark:text-indigo-400">{open ? "Hide" : "Edit"}</span>
        </button>

        <div className={`${open ? "mt-5 block" : "hidden"} lg:mt-0 lg:block`}>
          <h2 className="hidden text-base font-semibold lg:block">Inputs</h2>

          {locked && (
            <div className="mt-4 rounded-lg border-2 border-dashed border-violet-400 bg-violet-50 p-3 text-sm text-violet-900 dark:border-violet-500/60 dark:bg-violet-500/10 dark:text-violet-100">
              A simulation is active, so inputs are locked.
              <button type="button" onClick={exitSimulation} className="mt-1 block font-medium underline">
                Exit simulation
              </button>
            </div>
          )}

          <div className="mt-4 space-y-4">
            {INPUT_FIELDS.map((field) => {
              const id = `input-${field.key}`;
              const error = errors[field.key];
              return (
                <div key={field.key}>
                  <label htmlFor={id} className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    {field.label}
                  </label>
                  <div
                    className={`mt-1 flex items-center rounded-lg border bg-white focus-within:ring-2 focus-within:ring-indigo-500 dark:bg-slate-950 ${
                      error ? "border-red-500" : "border-slate-300 dark:border-slate-700"
                    } ${locked ? "opacity-60" : ""}`}
                  >
                    {field.prefix && <span className="pl-3 text-sm text-slate-500">{field.prefix}</span>}
                    <input
                      id={id}
                      inputMode="decimal"
                      autoComplete="off"
                      value={form[field.key]}
                      onChange={(e) => handleChange(field.key, e.target.value)}
                      disabled={locked}
                      aria-invalid={!!error}
                      aria-describedby={error ? `${id}-error` : undefined}
                      className="w-full min-w-0 bg-transparent px-3 py-2 text-right text-sm tabular-nums outline-none disabled:cursor-not-allowed"
                    />
                    {field.suffix && <span className="pr-3 text-sm text-slate-500">{field.suffix}</span>}
                  </div>
                  {error && (
                    <p id={`${id}-error`} className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {error}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {hasErrors && (
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              Fix the highlighted fields. Results show your last valid numbers.
            </p>
          )}

          <button type="button" onClick={resetInputs} className={`mt-4 w-full ${btnSecondary}`}>
            Reset to defaults
          </button>

          {/* Read-only constants from lib/config.ts */}
          <div className="mt-6 rounded-lg bg-slate-50 p-4 dark:bg-slate-800/50">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Fiverr fees (read-only)
            </h3>
            <dl className="mt-2 space-y-1.5 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600 dark:text-slate-400">Seller fee</dt>
                <dd className="tabular-nums">{pct(FIVERR_FEES.sellerFeeRate)} of order</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600 dark:text-slate-400">Buyer service fee</dt>
                <dd className="tabular-nums">{pct(FIVERR_FEES.buyerServiceFeeRate)} of order</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600 dark:text-slate-400">Small-order fee</dt>
                <dd className="tabular-nums">
                  {formatCurrency(FIVERR_FEES.smallOrderFee)} under {formatCurrency(FIVERR_FEES.smallOrderThreshold)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-600 dark:text-slate-400">VAT applies to</dt>
                <dd className="text-right">Order + buyer fees</dd>
              </div>
            </dl>
            <p className="mt-3 text-xs text-amber-700 dark:text-amber-300">{FEE_NOTE}</p>
          </div>
        </div>
      </Card>
    </aside>
  );
}