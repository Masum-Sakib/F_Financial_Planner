import { Packer } from "docx";
import { describe, expect, it } from "vitest";
import { calculate } from "../lib/calc";
import { DEFAULT_INPUTS } from "../lib/config";
import { safeFilename } from "../lib/download";
import { buildSummaryCsv, csvEscape } from "../lib/exportCsv";
import { buildDocx } from "../lib/exportDocx";
import {
  DEFAULT_DETAILS,
  buildReport,
  formatReportDate,
  parseReportDetails,
  reportToText,
  type ReportDetails,
} from "../lib/report";

const result = calculate(DEFAULT_INPUTS);
const details: ReportDetails = {
  ...DEFAULT_DETAILS,
  preparedBy: "Finance team",
  date: "2026-11-30",
  recommendation: "approve",
  outcome: "Strong case.",
};
const model = buildReport(DEFAULT_INPUTS, result, details, null);
const section = (id: string) => model.sections.find((s) => s.id === id);

describe("buildReport", () => {
  it("has every section in order", () => {
    expect(model.sections.map((s) => s.id)).toEqual([
      "executive-summary",
      "proposed-solution",
      "costs",
      "benefits",
      "per-project",
      "financial-summary",
      "outcome",
      "assumptions-risks",
      "approval",
    ]);
  });
  it("numbers the headings", () => {
    expect(model.sections[0].heading).toBe("1. Executive summary");
  });
  it("writes the current numbers into the summary", () => {
    const text = section("executive-summary")!.paragraphs.join(" ");
    expect(text).toContain("$16,168.75");
    expect(text).toContain("$10,000.00");
    expect(text).toContain("61.8%");
  });
  it("keeps the coordinator fee out of earnings", () => {
    const earningsRow = section("per-project")!.table!.rows.find((r) => r.cells[0] === "Earnings");
    expect(earningsRow?.cells[1]).toBe("$80.00");
  });
  it("includes management comments", () => {
    const notes = section("outcome")!.notes!;
    expect(notes.find((n) => n.label === "Investment outcome")?.text).toBe("Strong case.");
    expect(notes.find((n) => n.label === "Recommendation")?.text).toBe("Approve");
  });
  it("shows placeholders when comments are empty", () => {
    const empty = buildReport(DEFAULT_INPUTS, result, DEFAULT_DETAILS, null);
    const notes = empty.sections.find((s) => s.id === "outcome")!.notes!;
    expect(notes.find((n) => n.label === "Investment outcome")?.empty).toBe(true);
  });
  it("labels simulations everywhere", () => {
    const sim = buildReport(DEFAULT_INPUTS, result, details, { seed: 42 });
    expect(sim.simulation?.seed).toBe(42);
    expect(sim.sections[0].paragraphs[0]).toContain("simulation");
    expect(reportToText(sim)).toContain("SIMULATION");
  });
});

describe("report details", () => {
  it("formats the date", () => expect(formatReportDate("2026-11-30")).toBe("30 November 2026"));
  it("returns empty for no date", () => expect(formatReportDate("")).toBe(""));
  it("falls back to defaults for garbage", () => expect(parseReportDetails(null)).toEqual(DEFAULT_DETAILS));
  it("rejects unknown recommendations", () => {
    expect(parseReportDetails({ recommendation: "yes please" }).recommendation).toBe("not-set");
  });
  it("trims very long comments", () => {
    expect(parseReportDetails({ outcome: "x".repeat(5000) }).outcome).toHaveLength(4000);
  });
});

describe("reportToText", () => {
  it("includes title, headings and details", () => {
    const text = reportToText(model);
    expect(text).toContain(DEFAULT_DETAILS.title.toUpperCase());
    expect(text).toContain("7. Investment outcome and comments");
    expect(text).toContain("Finance team");
  });
});

describe("CSV", () => {
  it("escapes commas and quotes", () => {
    expect(csvEscape("a,b")).toBe('"a,b"');
    expect(csvEscape('say "hi"')).toBe('"say ""hi"""');
  });
  it("writes plain numbers", () => {
    const csv = buildSummaryCsv(DEFAULT_INPUTS, result, null);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("Overall cost (USD),3233.75,16168.75");
  });
  it("labels simulations", () => {
    expect(buildSummaryCsv(DEFAULT_INPUTS, result, 7)).toContain("SIMULATION (seed 7)");
  });
});

describe("safeFilename", () => {
  it("cleans titles", () => {
    expect(safeFilename("Fiverr Plan: Q4!", "2026-11-30", "pdf")).toBe("fiverr-plan-q4-2026-11-30.pdf");
  });
  it("has a fallback", () => expect(safeFilename("", "", "csv")).toBe("business-case.csv"));
});

describe("buildDocx", () => {
  it("creates a valid Word file", async () => {
    const buffer = await Packer.toBuffer(buildDocx(model));
    expect(buffer.length).toBeGreaterThan(1000);
  });
});