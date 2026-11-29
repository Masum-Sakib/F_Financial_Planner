import { describe, expect, it } from "vitest";
import { DEFAULT_INPUTS } from "../lib/config";
import {
  DEFAULT_SIM_RANGES,
  mulberry32,
  parseRangeForm,
  parseSeed,
  randomInRange,
  rangesFromData,
  rangesToForm,
  simulateInputs,
} from "../lib/simulate";

describe("mulberry32", () => {
  it("gives the same sequence for the same seed", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
  it("returns numbers between 0 and 1", () => {
    const rand = mulberry32(7);
    for (let i = 0; i < 1000; i++) {
      const v = rand();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe("randomInRange", () => {
  it("returns the exact value when min equals max", () => {
    expect(randomInRange(mulberry32(1), { min: 5, max: 5 }, { decimals: 2 })).toBe(5);
    expect(randomInRange(mulberry32(1), { min: 9, max: 9 }, { integer: true, decimals: 0 })).toBe(9);
  });
});

describe("simulateInputs", () => {
  it("is repeatable with the same seed", () => {
    expect(simulateInputs(DEFAULT_INPUTS, DEFAULT_SIM_RANGES, 123)).toEqual(
      simulateInputs(DEFAULT_INPUTS, DEFAULT_SIM_RANGES, 123)
    );
  });
  it("differs with a different seed", () => {
    expect(simulateInputs(DEFAULT_INPUTS, DEFAULT_SIM_RANGES, 1)).not.toEqual(
      simulateInputs(DEFAULT_INPUTS, DEFAULT_SIM_RANGES, 2)
    );
  });
  it("stays inside every range", () => {
    for (let seed = 0; seed < 200; seed++) {
      const s = simulateInputs(DEFAULT_INPUTS, DEFAULT_SIM_RANGES, seed);
      for (const key of ["orderValue", "projectsPerAccount", "vatPercent", "coordinatorFee"] as const) {
        expect(s[key]).toBeGreaterThanOrEqual(DEFAULT_SIM_RANGES[key].min);
        expect(s[key]).toBeLessThanOrEqual(DEFAULT_SIM_RANGES[key].max);
      }
      expect(Number.isInteger(s.projectsPerAccount)).toBe(true);
    }
  });
  it("keeps accounts and period unchanged", () => {
    const s = simulateInputs(DEFAULT_INPUTS, DEFAULT_SIM_RANGES, 99);
    expect(s.accounts).toBe(DEFAULT_INPUTS.accounts);
    expect(s.periodDays).toBe(DEFAULT_INPUTS.periodDays);
  });
});

describe("parseRangeForm", () => {
  const form = rangesToForm(DEFAULT_SIM_RANGES);

  it("accepts the defaults", () => {
    expect(parseRangeForm(form).ranges).toEqual(DEFAULT_SIM_RANGES);
  });
  it("rejects min greater than max", () => {
    const r = parseRangeForm({ ...form, orderValue: { min: "300", max: "50" } });
    expect(r.errors.orderValue).toMatch(/greater/);
  });
  it("rejects negatives", () => {
    expect(parseRangeForm({ ...form, coordinatorFee: { min: "-1", max: "5" } }).ranges).toBeNull();
  });
  it("rejects VAT above 100", () => {
    expect(parseRangeForm({ ...form, vatPercent: { min: "0", max: "120" } }).errors.vatPercent).toBeDefined();
  });
  it("rejects fractional projects", () => {
    const r = parseRangeForm({ ...form, projectsPerAccount: { min: "2.5", max: "10" } });
    expect(r.errors.projectsPerAccount).toBe("Whole numbers only");
  });
});

describe("rangesFromData", () => {
  it("returns null for bad data", () => {
    expect(rangesFromData("nonsense")).toBeNull();
    expect(rangesFromData({ orderValue: { min: "a", max: 5 } })).toBeNull();
  });
  it("accepts valid saved ranges", () => {
    expect(rangesFromData(DEFAULT_SIM_RANGES)).toEqual(DEFAULT_SIM_RANGES);
  });
});

describe("parseSeed", () => {
  it("accepts whole numbers", () => expect(parseSeed("42")).toBe(42));
  it("rejects negatives and text", () => {
    expect(parseSeed("-1")).toBeNull();
    expect(parseSeed("abc")).toBeNull();
  });
  it("rejects seeds that are too large", () => expect(parseSeed("4294967296")).toBeNull());
});