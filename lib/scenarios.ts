/**
 * Scenario storage: three fixed slots, so there can never be more than 3.
 * Pure functions only; the component handles reading/writing storage.
 */
import { parseInputs } from "./parse";
import type { Inputs } from "./types";

export const SCENARIO_SLOTS = [
  { id: "conservative", label: "Conservative" },
  { id: "expected", label: "Expected" },
  { id: "optimistic", label: "Optimistic" },
] as const;

export type ScenarioId = (typeof SCENARIO_SLOTS)[number]["id"];
export type SavedScenario = { inputs: Inputs; savedAt: string };
export type ScenarioMap = Partial<Record<ScenarioId, SavedScenario>>;

/** Keeps only valid scenarios from saved data. */
export function parseScenarios(data: unknown): ScenarioMap {
  const result: ScenarioMap = {};
  if (!data || typeof data !== "object") return result;
  const obj = data as Record<string, unknown>;

  for (const slot of SCENARIO_SLOTS) {
    const entry = obj[slot.id];
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    const inputs = parseInputs(record.inputs);
    if (inputs) {
      result[slot.id] = {
        inputs,
        savedAt: typeof record.savedAt === "string" ? record.savedAt : "",
      };
    }
  }
  return result;
}

/** Returns a new map with the scenario saved in the given slot. */
export function saveScenario(
  map: ScenarioMap,
  id: ScenarioId,
  inputs: Inputs,
  now: Date = new Date()
): ScenarioMap {
  return { ...map, [id]: { inputs: { ...inputs }, savedAt: now.toISOString() } };
}

/** Returns a new map without the given slot. */
export function removeScenario(map: ScenarioMap, id: ScenarioId): ScenarioMap {
  const next = { ...map };
  delete next[id];
  return next;
}