import { describe, expect, it } from "vitest";
import {
  bucketFor,
  buildAgeing,
  buildBalanceSheet,
  buildProfitAndLoss,
  daysOverdue,
  presetPeriod,
  type LedgerLine,
} from "./reports";

const line = (
  account_type: LedgerLine["account_type"],
  code: string,
  debit: number,
  credit: number,
  entry_date = "2026-11-10",
): LedgerLine => ({
  account_id: code,
  account_code: code,
  account_name: `Account ${code}`,
  account_type,
  entry_date,
  debit,
  credit,
});

// One ticket sale (sale 50,000 on credit, cost 44,000 owed to the airline),
// one office rent expense paid in cash, and the owner's opening capital.
const LINES: LedgerLine[] = [
  line("asset", "1100", 100_000, 0, "2026-01-01"), // cash
  line("equity", "3000", 0, 100_000, "2026-01-01"), // capital
  line("asset", "1200", 50_000, 0), // client receivable
  line("revenue", "4000", 0, 50_000), // ticket sales
  line("cost_of_sales", "5000", 44_000, 0), // airline cost
  line("liability", "2100", 0, 44_000), // supplier payable
  line("expense", "6100", 3_000, 0), // rent
  line("asset", "1100", 0, 3_000), // cash out
  line("revenue", "4000", 0, 9_999, "2026-12-02"), // next month, out of period
  line("asset", "1200", 9_999, 0, "2026-12-02"),
];

describe("buildProfitAndLoss", () => {
  it("totals sales, cost of sales and expenses for the period only", () => {
    const pnl = buildProfitAndLoss(LINES, "2026-11-01", "2026-11-30");
    expect(pnl.revenue.total).toBe(50_000);
    expect(pnl.costOfSales.total).toBe(44_000);
    expect(pnl.expenses.total).toBe(3_000);
    expect(pnl.grossProfit).toBe(6_000);
    expect(pnl.netProfit).toBe(3_000);
    expect(pnl.margin).toBeCloseTo(6);
  });

  it("has no margin when there are no sales", () => {
    expect(buildProfitAndLoss([], "2026-11-01", "2026-11-30").margin).toBeNull();
  });
});

describe("buildBalanceSheet", () => {
  it("balances once current earnings are added to equity", () => {
    const bs = buildBalanceSheet(LINES, "2026-11-30");
    expect(bs.assets.total).toBe(147_000);
    expect(bs.liabilities.total).toBe(44_000);
    expect(bs.equity.total).toBe(100_000);
    expect(bs.currentEarnings).toBe(3_000);
    expect(bs.difference).toBe(0);
  });

  it("includes later entries when the date moves forward", () => {
    const bs = buildBalanceSheet(LINES, "2026-12-31");
    expect(bs.currentEarnings).toBe(12_999);
    expect(bs.difference).toBe(0);
  });
});

describe("ageing", () => {
  it("counts days from the due date, or the document date when there is none", () => {
    expect(daysOverdue({ doc_date: "2026-11-01", due_date: "2026-11-15" }, "2026-11-20")).toBe(5);
    expect(daysOverdue({ doc_date: "2026-11-01", due_date: null }, "2026-11-20")).toBe(19);
  });

  it("puts each document in one bucket", () => {
    expect(bucketFor(-3)).toBe("current");
    expect(bucketFor(0)).toBe("current");
    expect(bucketFor(1)).toBe("d1_30");
    expect(bucketFor(30)).toBe("d1_30");
    expect(bucketFor(31)).toBe("d31_60");
    expect(bucketFor(90)).toBe("d61_90");
    expect(bucketFor(91)).toBe("d90_plus");
  });

  it("groups by party and sorts by the biggest balance", () => {
    const doc = (id: string, party: string, due: string, balance: number) => ({
      id,
      party_id: party,
      party_name: party,
      doc_no: id,
      doc_date: "2026-08-01",
      due_date: due,
      balance,
    });
    const result = buildAgeing(
      [
        doc("a", "Rahman Travels", "2026-12-20", 1_000),
        doc("b", "Rahman Travels", "2026-11-25", 2_000),
        doc("c", "Karim", "2026-08-01", 5_000),
      ],
      "2026-12-08",
    );
    expect(result.rows.map((r) => r.party_name)).toEqual(["Karim", "Rahman Travels"]);
    expect(result.rows[1]).toMatchObject({
      current: 1_000,
      d1_30: 2_000,
      total: 3_000,
      documents: 2,
    });
    expect(result.totals.d90_plus).toBe(5_000);
    expect(result.grandTotal).toBe(8_000);
    expect(result.overdue).toBe(7_000);
  });
});

describe("presetPeriod", () => {
  it("handles month and year boundaries", () => {
    const jan = new Date(2027, 0, 15);
    expect(presetPeriod("last_month", jan)).toEqual({ from: "2026-12-01", to: "2026-12-31" });
    expect(presetPeriod("this_quarter", jan)).toEqual({ from: "2027-01-01", to: "2027-03-31" });
    expect(presetPeriod("this_month", new Date(2028, 1, 10))).toEqual({
      from: "2028-02-01",
      to: "2028-02-29",
    });
  });
});
