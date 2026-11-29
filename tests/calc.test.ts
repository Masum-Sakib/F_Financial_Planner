import { describe, expect, it } from "vitest";
import {
  calcBuyerServiceFee,
  calcEarnings,
  calcProject,
  calcSellerFee,
  calcShareReturned,
  calcSmallOrderFee,
  calcTotals,
  calcVat,
  calculate,
  formatCurrency,
  formatNumber,
  formatPercent,
  getWarnings,
  inputsToForm,
  roundMoney,
  validateInputs,
} from "../lib/calc";
import { DEFAULT_INPUTS } from "../lib/config";

const ids = (inputs = DEFAULT_INPUTS) =>
  getWarnings(inputs, calculate(inputs)).map((w) => w.id);

describe("basic fees", () => {
  it("seller fee is 20% of order value", () => {
    expect(calcSellerFee(100)).toBeCloseTo(20);
  });
  it("earnings are order value minus seller fee", () => {
    expect(calcEarnings(100)).toBeCloseTo(80);
  });
  it("buyer service fee is 5.5%", () => {
    expect(calcBuyerServiceFee(100)).toBeCloseTo(5.5);
  });
});

describe("calcSmallOrderFee", () => {
  it("charges $3.50 under $200", () => expect(calcSmallOrderFee(199.99)).toBe(3.5));
  it("charges nothing at exactly $200", () => expect(calcSmallOrderFee(200)).toBe(0));
  it("charges nothing above $200", () => expect(calcSmallOrderFee(500)).toBe(0));
});

describe("calcVat", () => {
  it("taxes order + buyer fee + small-order fee", () => {
    // (100 + 5.5 + 3.5) × 15% = 16.35
    expect(calcVat(100, 15)).toBeCloseTo(16.35);
  });
  it("returns 0 at 0% VAT", () => expect(calcVat(100, 0)).toBe(0));
  it("leaves out the small-order fee at $200+", () => {
    // (200 + 11) × 15% = 31.65
    expect(calcVat(200, 15)).toBeCloseTo(31.65);
  });
});

describe("calcProject", () => {
  it("matches the default business case", () => {
    const p = calcProject(DEFAULT_INPUTS);
    expect(p.buyerTotal).toBeCloseTo(125.35);
    expect(p.overallCost).toBeCloseTo(129.35);
    expect(p.earnings).toBeCloseTo(80);
  });
  it("handles 0% VAT", () => {
    const p = calcProject({ ...DEFAULT_INPUTS, vatPercent: 0 });
    expect(p.vat).toBe(0);
    expect(p.buyerTotal).toBeCloseTo(109);
    expect(p.overallCost).toBeCloseTo(113);
  });
});

describe("calcShareReturned", () => {
  it("divides earnings by cost", () => expect(calcShareReturned(80, 160)).toBe(0.5));
  it("returns 0 when cost is 0", () => expect(calcShareReturned(10, 0)).toBe(0));
});

describe("calcTotals", () => {
  it("multiplies per-project values for one account", () => {
    const t = calcTotals(calcProject(DEFAULT_INPUTS), 25);
    expect(t.orderValue).toBeCloseTo(2500);
    expect(t.buyerFees).toBeCloseTo(225);
    expect(t.vat).toBeCloseTo(408.75);
    expect(t.coordinatorFees).toBeCloseTo(100);
    expect(t.overallCost).toBeCloseTo(3233.75);
    expect(t.earnings).toBeCloseTo(2000);
    expect(t.nonReturned).toBeCloseTo(1233.75);
  });
});

describe("calculate", () => {
  it("totals all accounts", () => {
    const r = calculate(DEFAULT_INPUTS);
    expect(r.totalProjects).toBe(125);
    expect(r.allAccounts.overallCost).toBeCloseTo(16168.75);
    expect(r.allAccounts.earnings).toBeCloseTo(10000);
    expect(r.allAccounts.nonReturned).toBeCloseTo(6168.75);
    expect(r.allAccounts.shareReturned).toBeCloseTo(80 / 129.35, 10);
  });
});

describe("rounding", () => {
  it("rounds 1.005 up to 1.01", () => expect(roundMoney(1.005)).toBe(1.01));
  it("rounds to 2 decimals", () => expect(roundMoney(16168.749)).toBe(16168.75));
  it("keeps calculations unrounded", () => {
    expect(calcSellerFee(33.33)).toBeCloseTo(6.666, 10);
    expect(calcSellerFee(33.33)).not.toBe(6.67);
  });
});

describe("formatting", () => {
  it("formats currency", () => expect(formatCurrency(1234.5)).toBe("$1,234.50"));
  it("formats percent", () => expect(formatPercent(0.5)).toBe("50.0%"));
  it("formats numbers", () => expect(formatNumber(1250)).toBe("1,250"));
});

describe("validateInputs", () => {
  const form = inputsToForm(DEFAULT_INPUTS);

  it("accepts the defaults", () => {
    expect(validateInputs(form).values).toEqual(DEFAULT_INPUTS);
  });
  it("rejects negatives", () => {
    expect(validateInputs({ ...form, orderValue: "-5" }).errors.orderValue).toMatch(/negative/i);
  });
  it("rejects letters", () => {
    expect(validateInputs({ ...form, orderValue: "abc" }).errors.orderValue).toBe("Numbers only");
  });
  it("rejects VAT over 100%", () => {
    expect(validateInputs({ ...form, vatPercent: "101" }).values).toBeNull();
  });
  it("rejects fractional accounts", () => {
    expect(validateInputs({ ...form, accounts: "2.5" }).errors.accounts).toBe("Whole numbers only");
  });
  it("rejects a 0-day period", () => {
    expect(validateInputs({ ...form, periodDays: "0" }).errors.periodDays).toBeDefined();
  });
  it("requires every field", () => {
    expect(validateInputs({ ...form, coordinatorFee: "" }).errors.coordinatorFee).toBe("Required");
  });
});

describe("inputsToForm", () => {
  it("turns numbers into text", () => {
    expect(inputsToForm(DEFAULT_INPUTS).orderValue).toBe("100");
  });
});

describe("getWarnings", () => {
  it("flags the default case correctly", () => {
    const list = ids();
    expect(list).toContain("small-order");
    expect(list).toContain("cost-exceeds-earnings");
    expect(list).toContain("buyer-pays-reminder");
    expect(list).not.toContain("coordinator-high"); // $4 is under 10% of $80
    expect(list).not.toContain("high-volume");
  });
  it("flags a high coordinator fee", () => {
    expect(ids({ ...DEFAULT_INPUTS, coordinatorFee: 9 })).toContain("coordinator-high");
  });
  it("flags more than 1 project per account per day", () => {
    expect(ids({ ...DEFAULT_INPUTS, projectsPerAccount: 50 })).toContain("high-volume");
  });
  it("skips the small-order warning at $200+", () => {
    expect(ids({ ...DEFAULT_INPUTS, orderValue: 250 })).not.toContain("small-order");
  });
});

describe("coordinator fee", () => {
  it("adds to overall cost but never reduces earnings", () => {
    const low = calcProject({ ...DEFAULT_INPUTS, coordinatorFee: 0 });
    const high = calcProject({ ...DEFAULT_INPUTS, coordinatorFee: 10 });
    expect(high.overallCost - low.overallCost).toBeCloseTo(10);
    expect(high.earnings).toBe(low.earnings);
  });
});