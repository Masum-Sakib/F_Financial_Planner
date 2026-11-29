/**
 * Scenario Simulator: random inputs inside ranges the user sets.
 * A seed makes results repeatable: same seed + same ranges = same numbers.
 * The UI always labels this output "Simulation". It never represents real orders.
 */
import type { Inputs } from "./types";

export type Range = { min: number; max: number };
export type SimKey = "orderValue" | "projectsPerAccount" | "vatPercent" | "coordinatorFee";
export type SimRanges = Record<SimKey, Range>;
export type RangeForm = Record<SimKey, { min: string; max: string }>;
export type RangeErrors = Partial<Record<SimKey, string>>;

type SimFieldConfig = {
  key: SimKey;
  label: string;
  prefix?: string;
  suffix?: string;
  integer?: boolean;
  /** Highest allowed max value (VAT can't exceed 100). */
  max?: number;
  /** Decimal places for generated values. */
  decimals: number;
};

/** The order here is the order random numbers are drawn. Don't reorder,
 *  or old seeds will produce different results. */
export const SIM_FIELDS: SimFieldConfig[] = [
  { key: "orderValue", label: "Order value", prefix: "$", decimals: 2 },
  { key: "projectsPerAccount", label: "Projects per account", integer: true, decimals: 0 },
  { key: "vatPercent", label: "VAT", suffix: "%", max: 100, decimals: 1 },
  { key: "coordinatorFee", label: "Coordinator fee", prefix: "$", decimals: 2 },
];

export const DEFAULT_SIM_RANGES: SimRanges = {
  orderValue: { min: 50, max: 300 },
  projectsPerAccount: { min: 10, max: 40 },
  vatPercent: { min: 0, max: 20 },
  coordinatorFee: { min: 2, max: 8 },
};

export const MAX_SEED = 4294967295;

/** mulberry32: a small, well-known seeded random generator. Returns numbers in [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Picks a value inside the range (inclusive for whole numbers). */
export function randomInRange(
  rand: () => number,
  range: Range,
  field: Pick<SimFieldConfig, "integer" | "decimals">
): number {
  if (field.integer) {
    return range.min + Math.floor(rand() * (range.max - range.min + 1));
  }
  const raw = range.min + rand() * (range.max - range.min);
  const factor = 10 ** field.decimals;
  const rounded = Math.round(raw * factor) / factor;
  return Math.min(range.max, Math.max(range.min, rounded));
}

/** Copies the base inputs and replaces the simulated fields.
 *  Accounts and period always stay as the user set them. */
export function simulateInputs(base: Inputs, ranges: SimRanges, seed: number): Inputs {
  const rand = mulberry32(seed);
  const next: Inputs = { ...base };
  for (const field of SIM_FIELDS) {
    next[field.key] = randomInRange(rand, ranges[field.key], field);
  }
  return next;
}

/* ---------- Validation for the range boxes ---------- */

const NUMBER_PATTERN = /^(\d+\.?\d*|\.\d+)$/;

export function rangesToForm(ranges: SimRanges): RangeForm {
  const form = {} as RangeForm;
  for (const f of SIM_FIELDS) {
    form[f.key] = { min: String(ranges[f.key].min), max: String(ranges[f.key].max) };
  }
  return form;
}

export function parseRangeForm(form: RangeForm): { ranges: SimRanges | null; errors: RangeErrors } {
  const errors: RangeErrors = {};
  const ranges = {} as SimRanges;

  for (const f of SIM_FIELDS) {
    const minText = (form[f.key]?.min ?? "").trim();
    const maxText = (form[f.key]?.max ?? "").trim();

    if (!NUMBER_PATTERN.test(minText) || !NUMBER_PATTERN.test(maxText)) {
      errors[f.key] = "Enter numbers only, no negatives";
      continue;
    }
    const min = Number(minText);
    const max = Number(maxText);

    if (f.integer && (!Number.isInteger(min) || !Number.isInteger(max))) {
      errors[f.key] = "Whole numbers only";
    } else if (f.max !== undefined && max > f.max) {
      errors[f.key] = `Max can't be above ${f.max}`;
    } else if (min > max) {
      errors[f.key] = "Min must not be greater than max";
    } else {
      ranges[f.key] = { min, max };
    }
  }

  return { ranges: Object.keys(errors).length ? null : ranges, errors };
}

/** Checks ranges loaded from storage. Returns null if anything is wrong. */
export function rangesFromData(data: unknown): SimRanges | null {
  if (!data || typeof data !== "object") return null;
  const obj = data as Record<string, { min?: unknown; max?: unknown } | undefined>;
  const form = {} as RangeForm;
  for (const f of SIM_FIELDS) {
    const r = obj[f.key];
    form[f.key] = {
      min: typeof r?.min === "number" ? String(r.min) : "",
      max: typeof r?.max === "number" ? String(r.max) : "",
    };
  }
  return parseRangeForm(form).ranges;
}

/* ---------- Seed ---------- */

/** "42" → 42. Returns null for anything that isn't a whole number in range. */
export function parseSeed(text: string): number | null {
  const t = text.trim();
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return n <= MAX_SEED ? n : null;
}

/** A fresh 6-digit seed, easy to read and write down. */
export function randomSeed(): number {
  return Math.floor(Math.random() * 1_000_000);
}