import { describe, expect, it } from "vitest";
import { effectiveStatus, nextQuoteNo, quoteTotal } from "./quotations";

describe("quotations", () => {
  it("totals line items and takes off the discount, never below zero", () => {
    const items = [
      { description: "Air", qty: 2, unit_price: 10_000 },
      { description: "Hotel", qty: 1, unit_price: 5_000 },
    ];
    expect(quoteTotal({ items, discount: 1_000 })).toEqual({ subtotal: 25_000, total: 24_000 });
    expect(quoteTotal({ items, discount: 99_000 }).total).toBe(0);
  });

  it("treats a sent quotation past its date as expired", () => {
    expect(effectiveStatus({ status: "sent", valid_until: "2026-12-01" }, "2026-12-08")).toBe(
      "expired",
    );
    expect(effectiveStatus({ status: "accepted", valid_until: "2026-12-01" }, "2026-12-08")).toBe(
      "accepted",
    );
    expect(effectiveStatus({ status: "sent", valid_until: "2026-12-08" }, "2026-12-08")).toBe(
      "sent",
    );
  });

  it("numbers quotations per year", () => {
    expect(nextQuoteNo([], 2026)).toBe("QT-2026-0001");
    expect(nextQuoteNo([{ quote_no: "QT-2026-0009" }, { quote_no: "QT-2025-0040" }], 2026)).toBe(
      "QT-2026-0010",
    );
  });
});
