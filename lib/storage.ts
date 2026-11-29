/**
 * Safe wrappers around localStorage. Storage can be blocked (private mode,
 * full storage, strict browser settings), so every call is wrapped in
 * try/catch and fails quietly instead of crashing the app.
 */

export const STORAGE_KEYS = {
  inputs: "fiverr-planner:inputs",
  scenarios: "fiverr-planner:scenarios",
  simRanges: "fiverr-planner:sim-ranges",
    report: "fiverr-planner:report",
} as const;

/** Reads and parses a saved value. Returns null if missing or unreadable. */
export function readJSON(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Saves a value. Returns false if the browser refused. */
export function writeJSON(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}