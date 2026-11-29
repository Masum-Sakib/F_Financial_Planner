import { describe, expect, it } from "vitest";
import { DEFAULT_INPUTS } from "../lib/config";
import { parseInputs } from "../lib/parse";
import { parseScenarios, removeScenario, saveScenario } from "../lib/scenarios";

describe("parseInputs", () => {
  it("accepts valid inputs", () => expect(parseInputs(DEFAULT_INPUTS)).toEqual(DEFAULT_INPUTS));
  it("rejects missing fields", () => expect(parseInputs({ orderValue: 100 })).toBeNull());
  it("rejects negatives", () => expect(parseInputs({ ...DEFAULT_INPUTS, accounts: -1 })).toBeNull());
  it("rejects non-objects", () => expect(parseInputs("hello")).toBeNull());
});

describe("scenarios", () => {
  const date = new Date("2026-01-01T00:00:00Z");

  it("saves into a slot with a timestamp", () => {
    const map = saveScenario({}, "expected", DEFAULT_INPUTS, date);
    expect(map.expected?.inputs).toEqual(DEFAULT_INPUTS);
    expect(map.expected?.savedAt).toBe("2026-01-01T00:00:00.000Z");
  });
  it("removes a slot", () => {
    const map = saveScenario({}, "expected", DEFAULT_INPUTS, date);
    expect(removeScenario(map, "expected").expected).toBeUndefined();
  });
  it("keeps valid saved scenarios and drops broken ones", () => {
    const parsed = parseScenarios({
      expected: { inputs: DEFAULT_INPUTS, savedAt: "2026-01-01" },
      optimistic: { inputs: { orderValue: "bad" } },
      unknownSlot: { inputs: DEFAULT_INPUTS },
    });
    expect(parsed.expected?.inputs).toEqual(DEFAULT_INPUTS);
    expect(parsed.optimistic).toBeUndefined();
    expect(Object.keys(parsed)).toEqual(["expected"]);
  });
  it("returns an empty map for garbage", () => {
    expect(parseScenarios(null)).toEqual({});
  });
});