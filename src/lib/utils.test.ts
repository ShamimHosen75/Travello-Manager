import { describe, expect, it } from "vitest";
import { localDateISO } from "./utils";

describe("localDateISO", () => {
  it("formats the local calendar date, not the UTC date", () => {
    // 00:30 local time on 1 Jan: toISOString() would give 31 Dec in UTC+ zones.
    const justAfterMidnight = new Date(2026, 0, 1, 0, 30);
    expect(localDateISO(0, justAfterMidnight)).toBe("2026-01-01");
  });

  it("adds days across month and year boundaries", () => {
    const d = new Date(2026, 11, 30, 12);
    expect(localDateISO(1, d)).toBe("2026-12-31");
    expect(localDateISO(2, d)).toBe("2027-01-01");
    expect(localDateISO(-30, d)).toBe("2026-11-30");
  });
});
