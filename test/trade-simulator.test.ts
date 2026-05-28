import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";
import { TradeSimulator } from "../src/simulation/trade-simulator.js";

describe("TradeSimulator", () => {
  let dataDir: string;

  beforeEach(() => {
    dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "ib-sim-test-"));
  });

  afterEach(() => {
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  it("rejects trades below 2:1 reward risk", () => {
    const sim = new TradeSimulator({ dataDir, profile: { accountEquityUsd: 3500 } });
    const plan = sim.planTrade({
      symbol: "TEST",
      action: "BUY",
      entryPrice: 10,
      stopPrice: 9,
      targetPrice: 10.5,
    });
    expect(plan.approved).toBe(false);
    expect(plan.rejections.some((r) => r.includes("Reward:risk"))).toBe(true);
  });

  it("approves sized long trade within 1% risk", () => {
    const sim = new TradeSimulator({ dataDir, profile: { accountEquityUsd: 3500 } });
    const plan = sim.planTrade({
      symbol: "TEST",
      action: "BUY",
      entryPrice: 100,
      stopPrice: 98,
      targetPrice: 106,
    });
    expect(plan.approved).toBe(true);
    expect(plan.quantity).toBe(17);
    expect(plan.plannedRiskDollars).toBeLessThanOrEqual(35.01);
    expect(plan.rewardRiskRatio).toBeGreaterThanOrEqual(2);
  });

  it("rejects invalid setup id", () => {
    const sim = new TradeSimulator({ dataDir, profile: { accountEquityUsd: 3500 } });
    const plan = sim.planTrade({
      symbol: "TEST",
      action: "BUY",
      entryPrice: 10,
      stopPrice: 9,
      targetPrice: 12,
      setup: "not_in_catalog",
    });
    expect(plan.approved).toBe(false);
    expect(plan.rejections.some((r) => r.includes("Unknown setup"))).toBe(true);
  });

  it("attaches strategy metadata for valid setup", () => {
    const sim = new TradeSimulator({ dataDir, profile: { accountEquityUsd: 3500 } });
    const plan = sim.planTrade({
      symbol: "TEST",
      action: "BUY",
      entryPrice: 10,
      stopPrice: 9,
      targetPrice: 12,
      setup: "hod_continuation",
    });
    expect(plan.approved).toBe(true);
    expect(plan.setupId).toBe("hod_continuation");
    expect(plan.strategyLabel).toContain("HOD");
  });

  it("warns on short-biased setup with BUY", () => {
    const sim = new TradeSimulator({ dataDir, profile: { accountEquityUsd: 3500 } });
    const plan = sim.planTrade({
      symbol: "TEST",
      action: "BUY",
      entryPrice: 10,
      stopPrice: 9,
      targetPrice: 12,
      setup: "broken_parabolic_short",
    });
    expect(plan.approved).toBe(true);
    expect(plan.warnings.some((w) => w.includes("short-biased"))).toBe(true);
  });

  it("records PnL on stop and target", () => {
    const sim = new TradeSimulator({ dataDir, profile: { accountEquityUsd: 3500 } });
    const { trade } = sim.placeSimulatedOrder({
      symbol: "TEST",
      action: "BUY",
      entryPrice: 10,
      stopPrice: 9,
      targetPrice: 12,
    });
    expect(trade).toBeDefined();

    const { closed } = sim.markToMarket({ TEST: 12 });
    expect(closed).toHaveLength(1);
    expect(closed[0].realizedPnl).toBe(2 * trade!.quantity);

    const summary = sim.getSessionSummary();
    expect(summary.dailyRealizedPnl).toBeGreaterThan(0);
  });
});
