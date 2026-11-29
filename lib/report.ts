/**
 * Business case report.
 * One "model" is built from the current numbers. The preview, the PDF,
 * the Word file and the copied text are all generated from it, so they
 * always say exactly the same thing.
 */
import { calcSmallOrderFee, formatCurrency, formatNumber, formatPercent } from "./calc";
import { FEE_NOTE, FIVERR_FEES } from "./config";
import type { CalcResult, Inputs } from "./types";

/* ------------------------------------------------------------------ */
/* Editable details                                                    */
/* ------------------------------------------------------------------ */

export const RECOMMENDATIONS = [
  { id: "not-set", label: "Not yet decided" },
  { id: "approve", label: "Approve" },
  { id: "approve-conditions", label: "Approve with conditions" },
  { id: "defer", label: "Defer" },
  { id: "reject", label: "Do not approve" },
] as const;

export type RecommendationId = (typeof RECOMMENDATIONS)[number]["id"];

export const CLASSIFICATIONS = ["Internal", "Confidential", "Strictly confidential"] as const;
export type Classification = (typeof CLASSIFICATIONS)[number];

export type ReportDetails = {
  title: string;
  preparedBy: string;
  preparedFor: string;
  /** "YYYY-MM-DD" from the date picker. */
  date: string;
  version: string;
  classification: Classification;
  recommendation: RecommendationId;
  /** The main assessment of the investment outcome. */
  outcome: string;
  /** Conditions, follow-ups and other management comments. */
  comments: string;
};

export const TEXT_LIMITS = { short: 120, long: 4000 } as const;

export const DEFAULT_DETAILS: ReportDetails = {
  title: "Fiverr Project Fulfilment Programme",
  preparedBy: "",
  preparedFor: "",
  date: "",
  version: "Draft v1",
  classification: "Internal",
  recommendation: "not-set",
  outcome: "",
  comments: "",
};

type TextKey = "title" | "preparedBy" | "preparedFor" | "version" | "outcome" | "comments";
const LONG_FIELDS: TextKey[] = ["outcome", "comments"];

/** Checks saved details. Anything invalid falls back to the default. */
export function parseReportDetails(data: unknown): ReportDetails {
  if (!data || typeof data !== "object") return { ...DEFAULT_DETAILS };
  const obj = data as Record<string, unknown>;

  const readText = (key: TextKey): string => {
    const value = obj[key];
    const limit = LONG_FIELDS.includes(key) ? TEXT_LIMITS.long : TEXT_LIMITS.short;
    return typeof value === "string" ? value.slice(0, limit) : DEFAULT_DETAILS[key];
  };

  return {
    title: readText("title"),
    preparedBy: readText("preparedBy"),
    preparedFor: readText("preparedFor"),
    date: typeof obj.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(obj.date) ? obj.date : "",
    version: readText("version"),
    classification: CLASSIFICATIONS.find((c) => c === obj.classification) ?? DEFAULT_DETAILS.classification,
    recommendation: RECOMMENDATIONS.find((r) => r.id === obj.recommendation)?.id ?? DEFAULT_DETAILS.recommendation,
    outcome: readText("outcome"),
    comments: readText("comments"),
  };
}

/** Today's date as "YYYY-MM-DD" in the user's own time zone. */
export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** "2026-11-30" → "30 November 2026". Empty or invalid → "". */
export function formatReportDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return "";
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

/* ------------------------------------------------------------------ */
/* Report model                                                        */
/* ------------------------------------------------------------------ */

export type ReportTone = "cost" | "return" | "neutral";

export type ReportTable = {
  columns: string[];
  rows: { cells: string[]; bold?: boolean; tone?: ReportTone }[];
};

export type KeyFigure = { label: string; value: string; tone: ReportTone };

export type ReportSection = {
  id: string;
  heading: string;
  paragraphs: string[];
  recommendation?: { id: RecommendationId; label: string };
  keyFigures?: KeyFigure[];
  bullets?: string[];
  table?: ReportTable;
  /** Labelled text blocks. `empty` marks a placeholder. */
  notes?: { label: string; text: string; empty?: boolean }[];
  /** Roles for the signature block. */
  signOff?: string[];
};

export type ReportModel = {
  title: string;
  classification: Classification;
  meta: { label: string; value: string }[];
  simulation: { seed: number } | null;
  sections: ReportSection[];
  footnote: string;
};

const DECISION_TEXT: Record<RecommendationId, string> = {
  "not-set": "Management is asked to review this business case and decide whether to proceed.",
  approve: "The recommendation is to approve the programme as set out in this business case.",
  "approve-conditions":
    "The recommendation is to approve the programme, subject to the conditions under Investment outcome and comments.",
  defer: "The recommendation is to defer a decision until the points under Investment outcome and comments are resolved.",
  reject: "The recommendation is not to approve the programme on the current figures.",
};

const pct = (rate: number) => `${+(rate * 100).toFixed(2)}%`;

export function buildReport(
  inputs: Inputs,
  result: CalcResult,
  details: ReportDetails,
  simulation: { seed: number } | null
): ReportModel {
  const fc = formatCurrency;
  const fp = formatPercent;
  const fn = formatNumber;

  const p = result.perProject;
  const per = result.perAccount;
  const all = result.allAccounts;
  const total = result.totalProjects;
  const perDay = inputs.periodDays > 0 ? inputs.projectsPerAccount / inputs.periodDays : 0;
  const hasSmallOrderFee = calcSmallOrderFee(inputs.orderValue) > 0;
  const notReturnedPerProject = p.overallCost - p.earnings;
  const recommendation: { id: RecommendationId; label: string } =
    RECOMMENDATIONS.find((r) => r.id === details.recommendation) ?? RECOMMENDATIONS[0];

  /** One cost line: per project, per account, all accounts. */
  const costRow = (label: string, perProject: number, extra: { bold?: boolean; tone?: ReportTone } = {}) => ({
    cells: [label, fc(perProject), fc(perProject * inputs.projectsPerAccount), fc(perProject * total)],
    ...extra,
  });

  // 1. Executive summary
  const execParagraphs = [
    `This business case sets out the financial effect of fulfilling ${fn(total)} Fiverr projects across ${fn(inputs.accounts)} accounts over ${inputs.periodDays} days, at an order value of ${fc(inputs.orderValue)} per project.`,
    `The total outlay is ${fc(all.overallCost)}. Of this, ${fc(all.earnings)} (${fp(all.shareReturned)}) comes back as earnings after Fiverr's ${pct(FIVERR_FEES.sellerFeeRate)} seller fee. The remaining ${fc(all.nonReturned)}, or ${fc(notReturnedPerProject)} per project, is the net cost of the programme.`,
    DECISION_TEXT[recommendation.id],
  ];
  if (simulation) {
    execParagraphs.unshift(
      `These figures come from a simulation (seed ${simulation.seed}). They are randomly generated test values, not real orders, and must not be used to make a decision.`
    );
  }

  const sections: ReportSection[] = [
    {
      id: "executive-summary",
      heading: "Executive summary",
      paragraphs: execParagraphs,
      recommendation,
      keyFigures: [
        { label: "Overall cost", value: fc(all.overallCost), tone: "cost" },
        { label: "Earnings returned", value: fc(all.earnings), tone: "return" },
        { label: "Share returned", value: fp(all.shareReturned), tone: "neutral" },
        { label: "Projects completed", value: fn(total), tone: "neutral" },
      ],
    },
    {
      id: "proposed-solution",
      heading: "Proposed solution",
      paragraphs: [
        `Complete ${fn(inputs.projectsPerAccount)} projects on each of ${fn(inputs.accounts)} Fiverr accounts over ${inputs.periodDays} days, a total of ${fn(total)} projects (about ${perDay.toFixed(2)} projects per account per day).`,
        `Each order is valued at ${fc(inputs.orderValue)}. Buyers pay Fiverr's ${pct(FIVERR_FEES.buyerServiceFeeRate)} service fee${
          hasSmallOrderFee
            ? `, a ${fc(FIVERR_FEES.smallOrderFee)} small-order fee (orders under ${fc(FIVERR_FEES.smallOrderThreshold)})`
            : ""
        } and VAT at ${inputs.vatPercent}% through the order.`,
        `A coordinator manages fulfilment at ${fc(inputs.coordinatorFee)} per project. The coordinator fee is part of the overall cost and is not deducted from earnings.`,
      ],
    },
    {
      id: "costs",
      heading: "Costs (base case)",
      paragraphs: [
        `The overall cost per project is ${fc(p.overallCost)}: the buyer total of ${fc(p.buyerTotal)} plus the coordinator fee of ${fc(p.coordinatorFee)}.`,
      ],
      table: {
        columns: ["Cost item", "Per project", "Per account", "All accounts"],
        rows: [
          costRow("Order value", p.orderValue),
          costRow(`Buyer service fee (${pct(FIVERR_FEES.buyerServiceFeeRate)})`, p.buyerServiceFee),
          costRow("Small-order fee", p.smallOrderFee),
          costRow(`VAT (${inputs.vatPercent}%)`, p.vat),
          costRow("Coordinator fee", p.coordinatorFee),
          costRow("Overall cost", p.overallCost, { bold: true, tone: "cost" }),
        ],
      },
    },
    {
      id: "benefits",
      heading: "Benefits (base case)",
      paragraphs: [
        `In the base case the programme completes ${fn(total)} projects. Earnings are the order value less Fiverr's ${pct(FIVERR_FEES.sellerFeeRate)} seller fee, which is ${fc(p.earnings)} per project.`,
      ],
      bullets: [
        `Amount back (earnings): ${fc(all.earnings)}`,
        `Overall cost: ${fc(all.overallCost)}`,
        `Projects completed: ${fn(total)}`,
        `Share of outlay returned: ${fp(all.shareReturned)}`,
        `Non-returned cost: ${fc(all.nonReturned)}`,
      ],
    },
    {
      id: "per-project",
      heading: "Per-project breakdown",
      paragraphs: ["Figures for a single order, before multiplying by the number of projects."],
      table: {
        columns: ["Item", "Amount"],
        rows: [
          { cells: ["Order value", fc(p.orderValue)] },
          { cells: [`Buyer service fee (${pct(FIVERR_FEES.buyerServiceFeeRate)})`, fc(p.buyerServiceFee)] },
          { cells: ["Small-order fee", fc(p.smallOrderFee)] },
          { cells: [`VAT (${inputs.vatPercent}%)`, fc(p.vat)] },
          { cells: ["Buyer total", fc(p.buyerTotal)], bold: true },
          { cells: ["Coordinator fee", fc(p.coordinatorFee)] },
          { cells: ["Overall cost", fc(p.overallCost)], bold: true, tone: "cost" },
          { cells: [`Fiverr seller fee (${pct(FIVERR_FEES.sellerFeeRate)})`, `− ${fc(p.sellerFee)}`], tone: "cost" },
          { cells: ["Earnings", fc(p.earnings)], bold: true, tone: "return" },
          { cells: ["Not returned", fc(notReturnedPerProject)], tone: "cost" },
        ],
      },
    },
    {
      id: "financial-summary",
      heading: "Financial summary",
      paragraphs: [`${inputs.periodDays}-day period, per account and across all ${fn(inputs.accounts)} accounts.`],
      table: {
        columns: ["Metric", "Per account", "All accounts"],
        rows: [
          { cells: ["Projects completed", fn(per.projects), fn(all.projects)] },
          { cells: ["Order value", fc(per.orderValue), fc(all.orderValue)] },
          { cells: ["Buyer fees", fc(per.buyerFees), fc(all.buyerFees)] },
          { cells: ["VAT", fc(per.vat), fc(all.vat)] },
          { cells: ["Coordinator fees", fc(per.coordinatorFees), fc(all.coordinatorFees)] },
          { cells: ["Overall cost", fc(per.overallCost), fc(all.overallCost)], bold: true, tone: "cost" },
          { cells: ["Earnings (amount back)", fc(per.earnings), fc(all.earnings)], bold: true, tone: "return" },
          { cells: ["Share of outlay returned", fp(per.shareReturned), fp(all.shareReturned)] },
          { cells: ["Non-returned cost", fc(per.nonReturned), fc(all.nonReturned)], tone: "cost" },
        ],
      },
    },
    {
      id: "outcome",
      heading: "Investment outcome and comments",
      paragraphs: [],
      notes: [
        { label: "Recommendation", text: recommendation.label, empty: recommendation.id === "not-set" },
        {
          label: "Investment outcome",
          text: details.outcome.trim() || "No assessment added yet.",
          empty: !details.outcome.trim(),
        },
        {
          label: "Conditions and comments",
          text: details.comments.trim() || "None.",
          empty: !details.comments.trim(),
        },
      ],
    },
    {
      id: "assumptions-risks",
      heading: "Assumptions and risks",
      paragraphs: [],
      bullets: [
        `Fiverr fees are taken as: seller fee ${pct(FIVERR_FEES.sellerFeeRate)}, buyer service fee ${pct(FIVERR_FEES.buyerServiceFeeRate)}, and a ${fc(FIVERR_FEES.smallOrderFee)} small-order fee on orders under ${fc(FIVERR_FEES.smallOrderThreshold)}. ${FEE_NOTE}`,
        "Clients pay the buyer service fee and VAT through the order.",
        `VAT is applied at ${inputs.vatPercent}% to the order value, buyer service fee and small-order fee.`,
        `The coordinator fee is a fixed ${fc(inputs.coordinatorFee)} per project and is carried in the overall cost, not deducted from earnings.`,
        `A volume of ${perDay.toFixed(2)} projects per account per day is assumed to be achievable${
          perDay > 1 ? "; this is unusually high and should be validated" : ""
        }.`,
        "Figures exclude withdrawal fees, currency conversion, income tax and internal staff costs.",
        "All orders must be placed and fulfilled in line with Fiverr's Terms of Service. Breaches can lead to account restrictions and loss of earnings.",
      ],
    },
    {
      id: "approval",
      heading: "Approval",
      paragraphs: ["Signatures below confirm review of this business case and the decision recorded in it."],
      signOff: ["Prepared by", "Reviewed by", "Approved by"],
    },
  ];

  return {
    title: details.title.trim() || DEFAULT_DETAILS.title,
    classification: details.classification,
    meta: [
      { label: "Prepared for", value: details.preparedFor.trim() || "—" },
      { label: "Prepared by", value: details.preparedBy.trim() || "—" },
      { label: "Date", value: formatReportDate(details.date) || "—" },
      { label: "Version", value: details.version.trim() || "—" },
    ],
    simulation,
    sections: sections.map((s, i) => ({ ...s, heading: `${i + 1}. ${s.heading}` })),
    footnote: `Generated with Fiverr Project Financial Planner. ${FEE_NOTE}`,
  };
}

/* ------------------------------------------------------------------ */
/* Plain text (copy to clipboard)                                      */
/* ------------------------------------------------------------------ */

function tableToText(t: ReportTable): string[] {
  const grid = [t.columns, ...t.rows.map((r) => r.cells)];
  const widths = t.columns.map((_, i) => Math.max(...grid.map((row) => (row[i] ?? "").length)));
  const line = (cells: string[]) =>
    cells
      .map((c, i) => (i === 0 ? c.padEnd(widths[i]) : c.padStart(widths[i])))
      .join("   ")
      .trimEnd();
  return [line(t.columns), widths.map((w) => "-".repeat(w)).join("   "), ...t.rows.map((r) => line(r.cells))];
}

export function reportToText(m: ReportModel): string {
  const out: string[] = [m.title.toUpperCase(), `Business case · ${m.classification}`, ""];
  for (const item of m.meta) out.push(`${item.label}: ${item.value}`);

  if (m.simulation) {
    out.push("", `*** SIMULATION (seed ${m.simulation.seed}): randomly generated figures, not real orders ***`);
  }

  for (const s of m.sections) {
    out.push("", "", s.heading, "=".repeat(s.heading.length), "");
    for (const p of s.paragraphs) out.push(p, "");
    if (s.recommendation) out.push(`Recommendation: ${s.recommendation.label}`, "");
    if (s.keyFigures) out.push(...s.keyFigures.map((k) => `- ${k.label}: ${k.value}`), "");
    if (s.bullets) out.push(...s.bullets.map((b) => `- ${b}`), "");
    if (s.table) out.push(...tableToText(s.table), "");
    if (s.notes) for (const n of s.notes) out.push(`${n.label}:`, n.text, "");
    if (s.signOff) {
      for (const role of s.signOff) out.push(`${role}: Name ______________  Signature ______________  Date __________`);
    }
  }

  out.push("", m.footnote);
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}