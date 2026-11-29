/**
 * Shared TypeScript types for the planner.
 * Keeping them in one place means every file agrees on the shape of the data.
 */

/** The six numbers the user can edit. */
export type Inputs = {
  orderValue: number;
  projectsPerAccount: number;
  accounts: number;
  periodDays: number;
  /** Stored as a percentage: 15 means 15%. */
  vatPercent: number;
  coordinatorFee: number;
};

export type InputKey = keyof Inputs;

/** Raw text typed into the input boxes, before validation. */
export type InputForm = Record<InputKey, string>;

/** One error message per field, only for fields that have a problem. */
export type InputErrors = Partial<Record<InputKey, string>>;

/** Describes how each input box looks and which values it accepts. */
export type InputFieldConfig = {
  key: InputKey;
  label: string;
  prefix?: string;
  suffix?: string;
  min: number;
  max?: number;
  integer?: boolean;
};

/** Every number for a single project (one order). */
export type ProjectBreakdown = {
  orderValue: number;
  sellerFee: number;
  earnings: number;
  buyerServiceFee: number;
  smallOrderFee: number;
  vat: number;
  buyerTotal: number;
  coordinatorFee: number;
  overallCost: number;
};

/** Totals for a group of projects (one account, or all accounts). */
export type Totals = {
  projects: number;
  orderValue: number;
  /** Buyer service fee + small-order fee. */
  buyerFees: number;
  vat: number;
  coordinatorFees: number;
  overallCost: number;
  earnings: number;
  /** earnings ÷ overallCost, as a ratio (0.62 = 62%). */
  shareReturned: number;
  /** overallCost − earnings. */
  nonReturned: number;
};

export type CalcResult = {
  perProject: ProjectBreakdown;
  totalProjects: number;
  perAccount: Totals;
  allAccounts: Totals;
};

export type WarningId =
  | "small-order"
  | "coordinator-high"
  | "cost-exceeds-earnings"
  | "high-volume"
  | "buyer-pays-reminder";

export type Warning = { id: WarningId; message: string };