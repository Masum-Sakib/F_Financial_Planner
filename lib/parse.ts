/**
 * Saved data can be old, edited or corrupted, so it is never trusted.
 * It is run through the same validation as the input boxes.
 */
import { validateInputs } from "./calc";
import { INPUT_FIELDS } from "./config";
import type { InputForm, Inputs } from "./types";

/** Turns unknown data into valid Inputs, or null if anything is wrong. */
export function parseInputs(data: unknown): Inputs | null {
  if (!data || typeof data !== "object") return null;
  const obj = data as Record<string, unknown>;
  const form = {} as InputForm;

  for (const field of INPUT_FIELDS) {
    const value = obj[field.key];
    form[field.key] = typeof value === "number" && Number.isFinite(value) ? String(value) : "";
  }

  return validateInputs(form).values;
}