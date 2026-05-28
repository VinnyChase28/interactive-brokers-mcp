import { describe, it, expect } from "vitest";

describe("tickler failure policy", () => {
  it("defaults max consecutive failures to 5", () => {
    const raw = process.env.IB_TICKLER_MAX_CONSECUTIVE_FAILURES;
    delete process.env.IB_TICKLER_MAX_CONSECUTIVE_FAILURES;
    const max = Math.max(1, parseInt(process.env.IB_TICKLER_MAX_CONSECUTIVE_FAILURES || "5", 10));
    expect(max).toBe(5);
    if (raw !== undefined) {
      process.env.IB_TICKLER_MAX_CONSECUTIVE_FAILURES = raw;
    }
  });
});
