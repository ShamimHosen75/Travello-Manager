import { describe, expect, it } from "vitest";
import { sortDeadlines, urgencyOf, type DeadlineItem } from "./deadlines";

describe("urgencyOf", () => {
  it("sorts a date into overdue, today, next 7 days or later", () => {
    expect(urgencyOf("2026-12-07", "2026-12-08")).toBe("overdue");
    expect(urgencyOf("2026-12-08", "2026-12-08")).toBe("today");
    expect(urgencyOf("2026-12-08T22:30:00+06:00", "2026-12-08")).toBe("today");
    expect(urgencyOf("2026-12-15", "2026-12-08")).toBe("soon");
    expect(urgencyOf("2026-12-16", "2026-12-08")).toBe("later");
    expect(urgencyOf("2027-01-02", "2026-12-30")).toBe("soon");
  });
});

describe("sortDeadlines", () => {
  it("puts the earliest date first", () => {
    const item = (id: string, date: string) => ({ id, date }) as DeadlineItem;
    expect(sortDeadlines([item("b", "2026-12-10"), item("a", "2026-12-08T09:00")]).map((i) => i.id)).toEqual([
      "a",
      "b",
    ]);
  });
});
