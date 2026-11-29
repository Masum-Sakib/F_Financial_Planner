/**
 * Pure calculation functions: numbers in, numbers out. No React, no UI.
 * Money stays unrounded in here; it is rounded only when displayed.
 */
import { CURRENCY, FIVERR_FEES, INPUT_FIELDS, WARNING_THRESHOLDS } from "./config";
import type {
  CalcResult,
  InputErrors,
  InputForm,
  Inputs,
  ProjectBreakdown,
  Totals,
  Warning,
} from "./types";

/* ------------------------------------------------------------------ */
/* Per-project fees (steps 1–8)                                        */
/* ------------------------------------------------------------------ */

/** Step 1: Fiverr keeps 20% of the order value. */
export function calcSellerFee(orderValue: number): number {
  return orderValue * FIVERR_FEES.sellerFeeRate;
}

/** Step 2: what the seller receives after Fiverr's fee. */
export function calcEarnings(orderValue: number): number {
  return orderValue - calcSellerFee(orderValue);
}

/** Step 3: buyer service fee, 5.5% of the order value. */
export function calcBuyerServiceFee(orderValue: number): number {
  return orderValue * FIVERR_FEES.buyerServiceFeeRate;
}

/** Step 4: $3.50 when the order is under $200, otherwise nothing. */
export function calcSmallOrderFee(orderValue: number): number {
  return orderValue < FIVERR_FEES.smallOrderThreshold ? FIVERR_FEES.smallOrderFee : 0;
}

/** Step 5: VAT on order value + buyer service fee + small-order fee. */
export function calcVat(orderValue: number, vatPercent: number): number {
  const taxable =
    orderValue + calcBuyerServiceFee(orderValue) + calcSmallOrderFee(orderValue);
  return taxable * (vatPercent / 100);
}

/** Steps 1–8 for one project. */
export function calcProject(inputs: Inputs): ProjectBreakdown {
  const { orderValue, vatPercent, coordinatorFee } = inputs;

  const sellerFee = calcSellerFee(orderValue);
  const earnings = orderValue - sellerFee;
  const buyerServiceFee = calcBuyerServiceFee(orderValue);
  const smallOrderFee = calcSmallOrderFee(orderValue);
  const vat = calcVat(orderValue, vatPercent);
  const buyerTotal = orderValue + buyerServiceFee + smallOrderFee + vat; // step 6

  return {
    orderValue,
    sellerFee,
    earnings,
    buyerServiceFee,
    smallOrderFee,
    vat,
    buyerTotal,
    coordinatorFee,
    // Step 7: the coordinator fee is part of the buyer's cost only.
    // It is NOT deducted from earnings.
    overallCost: buyerTotal + coordinatorFee,
  };
}

/* ------------------------------------------------------------------ */
/* Totals (steps 9–11)                                                 */
/* ------------------------------------------------------------------ */

/** Share of the outlay that comes back as earnings. Returns 0 if cost is 0. */
export function calcShareReturned(earnings: number, overallCost: number): number {
  return overallCost > 0 ? earnings / overallCost : 0;
}

/** Multiplies one project's numbers by a number of projects. */
export function calcTotals(project: ProjectBreakdown, projects: number): Totals {
  const overallCost = project.overallCost * projects;
  const earnings = project.earnings * projects;

  return {
    projects,
    orderValue: project.orderValue * projects,
    buyerFees: (project.buyerServiceFee + project.smallOrderFee) * projects,
    vat: project.vat * projects,
    coordinatorFees: project.coordinatorFee * projects,
    overallCost,
    earnings,
    shareReturned: calcShareReturned(earnings, overallCost),
    nonReturned: overallCost - earnings, // step 11
  };
}

/** The main entry point: everything the screens need. */
export function calculate(inputs: Inputs): CalcResult {
  const perProject = calcProject(inputs);
  const totalProjects = inputs.projectsPerAccount * inputs.accounts; // step 9

  return {
    perProject,
    totalProjects,
    perAccount: calcTotals(perProject, inputs.projectsPerAccount),
    allAccounts: calcTotals(perProject, totalProjects),
  };
}

/* ------------------------------------------------------------------ */
/* Rounding and formatting (display only)                              */
/* ------------------------------------------------------------------ */

/** Rounds to 2 decimals. Number.EPSILON fixes cases like 1.005 → 1.01. */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

const currencyFormatter = new Intl.NumberFormat(CURRENCY.locale, {
  style: "currency",
  currency: CURRENCY.code,
});
const percentFormatter = new Intl.NumberFormat(CURRENCY.locale, {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const numberFormatter = new Intl.NumberFormat(CURRENCY.locale);

/** 1234.5 → "$1,234.50" */
export function formatCurrency(value: number): string {
  return currencyFormatter.format(roundMoney(value));
}

/** 0.5 → "50.0%" */
export function formatPercent(ratio: number): string {
  return percentFormatter.format(ratio);
}

/** 1250 → "1,250" */
export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

/** Digits with an optional decimal point. No minus signs, no letters. */
const NUMBER_PATTERN = /^(\d+\.?\d*|\.\d+)$/;

/** Turns stored numbers back into text for the input boxes. */
export function inputsToForm(inputs: Inputs): InputForm {
  return {
    orderValue: String(inputs.orderValue),
    projectsPerAccount: String(inputs.projectsPerAccount),
    accounts: String(inputs.accounts),
    periodDays: String(inputs.periodDays),
    vatPercent: String(inputs.vatPercent),
    coordinatorFee: String(inputs.coordinatorFee),
  };
}

/**
 * Checks every field. Returns the numbers when all are valid,
 * otherwise `values` is null and `errors` says what is wrong.
 */
export function validateInputs(form: InputForm): {
  values: Inputs | null;
  errors: InputErrors;
} {
  const errors: InputErrors = {};
  const values: Partial<Inputs> = {};

  for (const field of INPUT_FIELDS) {
    const raw = (form[field.key] ?? "").trim();
    let error: string | null = null;

    if (raw === "") error = "Required";
    else if (raw.startsWith("-")) error = "No negative numbers";
    else if (!NUMBER_PATTERN.test(raw)) error = "Numbers only";
    else {
      const num = Number(raw);
      if (field.integer && !Number.isInteger(num)) error = "Whole numbers only";
      else if (num < field.min) error = `Must be at least ${field.min}`;
      else if (field.max !== undefined && num > field.max) error = `Must be ${field.max} or less`;
      else values[field.key] = num;
    }

    if (error) errors[field.key] = error;
  }

  const isValid = Object.keys(errors).length === 0;
  return { values: isValid ? (values as Inputs) : null, errors };
}

/* ------------------------------------------------------------------ */
/* Warnings                                                            */
/* ------------------------------------------------------------------ */

/** Yellow inline warnings based on the current numbers. */
export function getWarnings(inputs: Inputs, result: CalcResult): Warning[] {
  const warnings: Warning[] = [];
  const { perProject, allAccounts } = result;

  if (calcSmallOrderFee(inputs.orderValue) > 0) {
    warnings.push({
      id: "small-order",
      message: `Order value is under ${formatCurrency(FIVERR_FEES.smallOrderThreshold)}, so a ${formatCurrency(FIVERR_FEES.smallOrderFee)} small-order fee is added to each order.`,
    });
  }

  if (inputs.coordinatorFee > perProject.earnings * WARNING_THRESHOLDS.coordinatorShareOfEarnings) {
    warnings.push({
      id: "coordinator-high",
      message: `The coordinator fee (${formatCurrency(inputs.coordinatorFee)}) is more than 10% of earnings per project (${formatCurrency(perProject.earnings)}).`,
    });
  }

  if (allAccounts.overallCost > allAccounts.earnings) {
    warnings.push({
      id: "cost-exceeds-earnings",
      message: `Overall cost (${formatCurrency(allAccounts.overallCost)}) is greater than earnings (${formatCurrency(allAccounts.earnings)}). ${formatCurrency(allAccounts.nonReturned)} of the outlay is not returned.`,
    });
  }

  const perDay = inputs.periodDays > 0 ? inputs.projectsPerAccount / inputs.periodDays : 0;
  if (perDay > WARNING_THRESHOLDS.maxProjectsPerAccountPerDay) {
    warnings.push({
      id: "high-volume",
      message: `${perDay.toFixed(1)} projects per account per day is unusually high for a ${inputs.periodDays}-day period.`,
    });
  }

  warnings.push({
    id: "buyer-pays-reminder",
    message: "All figures assume clients pay the buyer fees and VAT through the order.",
  });

  return warnings;
}