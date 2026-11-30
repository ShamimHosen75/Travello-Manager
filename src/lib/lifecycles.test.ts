import { describe, expect, it } from "vitest";
import { allowedActions } from "./tickets";
import { allowedBookingActions, bookingPermission, canIssueTicket } from "./bookings";
import { matchFare, type AirlineFareRow } from "./airlines";
import { percentChange } from "./visa";
import { can, type Membership } from "./org";

describe("ticket lifecycle", () => {
  it("only offers refund payment after a refund request", () => {
    expect(allowedActions("refund_requested")).toEqual(["refund"]);
    expect(allowedActions("issued")).not.toContain("refund");
  });

  it("offers nothing on terminal statuses", () => {
    expect(allowedActions("void")).toEqual([]);
    expect(allowedActions("refunded")).toEqual([]);
  });
});

describe("booking lifecycle", () => {
  it("cannot act on ticketed, cancelled or expired bookings", () => {
    expect(allowedBookingActions("ticketed")).toEqual([]);
    expect(allowedBookingActions("cancelled")).toEqual([]);
    expect(canIssueTicket("expired")).toBe(false);
    expect(canIssueTicket("held")).toBe(true);
  });

  it("needs the cancel permission to cancel", () => {
    expect(bookingPermission("cancel")).toBe("ticket.cancel");
    expect(bookingPermission("confirm")).toBe("ticket.update");
  });
});

describe("matchFare", () => {
  const fare = {
    origin: "DAC",
    destination: "DXB",
    cabin_class: "economy",
    trip_type: "round",
  } as AirlineFareRow;

  it("matches case-insensitively with trimmed codes", () => {
    expect(
      matchFare([fare], {
        origin: " dac ",
        destination: "dxb",
        cabinClass: "economy",
        tripType: "round",
      }),
    ).toBe(fare);
  });

  it("returns nothing for an incomplete route or other class", () => {
    expect(
      matchFare([fare], {
        origin: "",
        destination: "DXB",
        cabinClass: "economy",
        tripType: "round",
      }),
    ).toBeUndefined();
    expect(
      matchFare([fare], {
        origin: "DAC",
        destination: "DXB",
        cabinClass: "business",
        tripType: "round",
      }),
    ).toBeUndefined();
  });
});

describe("percentChange", () => {
  it("handles a zero previous period", () => {
    expect(percentChange(0, 0)).toBe(0);
    expect(percentChange(100, 0)).toBeNull();
  });

  it("computes growth and decline", () => {
    expect(percentChange(150, 100)).toBe(50);
    expect(percentChange(50, 100)).toBe(-50);
  });
});

describe("can", () => {
  it("is false without a membership and true only for granted codes", () => {
    const m = { permissions: ["ticket.create"] } as Membership;
    expect(can(undefined, "ticket.create")).toBe(false);
    expect(can(m, "ticket.create")).toBe(true);
    expect(can(m, "ticket.refund")).toBe(false);
  });
});
