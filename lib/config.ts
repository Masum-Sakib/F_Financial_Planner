/**
 * All constants live here. When Fiverr changes its fees,
 * update the numbers in this file and the whole app follows.
 */
import type { InputFieldConfig, Inputs } from "./types";

export const FIVERR_FEES = {
  /** Fiverr keeps this share of the order value from the seller. */
  sellerFeeRate: 0.2,
  /** Fiverr charges the buyer this share of the order value. */
  buyerServiceFeeRate: 0.055,
  /** Extra fee charged to the buyer on small orders. */
  smallOrderFee: 3.5,
  /** Orders below this value pay the small-order fee. */
  smallOrderThreshold: 200,
} as const;

export const FEE_NOTE =
  "Fiverr fees change. Check Fiverr's pricing page before using these numbers.";

export const DEFAULT_INPUTS: Inputs = {
  orderValue: 100,
  projectsPerAccount: 25,
  accounts: 5,
  periodDays: 45,
  vatPercent: 15,
  coordinatorFee: 4,
};

/** The input boxes, in the order they appear on screen. */
export const INPUT_FIELDS: InputFieldConfig[] = [
  { key: "orderValue", label: "Order value per project", prefix: "$", min: 0 },
  { key: "projectsPerAccount", label: "Projects per account", suffix: "projects", min: 0, integer: true },
  { key: "accounts", label: "Number of accounts", suffix: "accounts", min: 0, integer: true },
  { key: "periodDays", label: "Period", suffix: "days", min: 1, integer: true },
  { key: "vatPercent", label: "VAT", suffix: "%", min: 0, max: 100 },
  { key: "coordinatorFee", label: "Coordinator fee per project", prefix: "$", min: 0 },
];

export const WARNING_THRESHOLDS = {
  /** Warn when the coordinator fee is above this share of earnings per project. */
  coordinatorShareOfEarnings: 0.1,
  /** Warn when one account completes more than this many projects per day. */
  maxProjectsPerAccountPerDay: 1,
} as const;

export const CURRENCY = { locale: "en-US", code: "USD" } as const;