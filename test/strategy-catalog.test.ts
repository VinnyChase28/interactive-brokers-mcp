import { describe, it, expect } from "vitest";
import {
  getAllStrategies,
  getStrategy,
  isValidStrategyId,
  listStrategies,
  getCategorySummary,
} from "../src/simulation/strategy-catalog.js";

describe("strategy-catalog", () => {
  it("has unique ids and non-empty criteria", () => {
    const all = getAllStrategies();
    const ids = new Set<string>();
    expect(all.length).toBeGreaterThanOrEqual(25);
    for (const s of all) {
      expect(s.id).toMatch(/^[a-z0-9_]+$/);
      expect(ids.has(s.id)).toBe(false);
      ids.add(s.id);
      expect(s.criteria.length).toBeGreaterThan(10);
      expect(s.entryHints.length).toBeGreaterThan(0);
    }
  });

  it("getStrategy returns null for unknown id", () => {
    expect(getStrategy("not_a_real_setup")).toBeNull();
    expect(isValidStrategyId("hod_continuation")).toBe(true);
    expect(isValidStrategyId("fake")).toBe(false);
  });

  it("listStrategies filters by category and fit", () => {
    const trend = listStrategies({ category: "trend" });
    expect(trend.every((s) => s.category === "trend")).toBe(true);
    expect(trend.length).toBeGreaterThan(0);

    const high = listStrategies({ smallAccountFit: "high" });
    expect(high.every((s) => s.smallAccountFit === "high")).toBe(true);
  });

  it("includes legacy setup ids", () => {
    expect(getStrategy("hod_continuation")).not.toBeNull();
    expect(getStrategy("vwap_reclaim")).not.toBeNull();
    expect(getStrategy("opening_range_break")).not.toBeNull();
  });

  it("category summary counts match catalog", () => {
    const all = getAllStrategies();
    const summary = getCategorySummary();
    const total = Object.values(summary).reduce((a, b) => a + b, 0);
    expect(total).toBe(all.length);
  });
});
