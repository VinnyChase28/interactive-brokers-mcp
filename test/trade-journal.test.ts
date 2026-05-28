import { describe, it, expect, beforeEach, afterEach } from "vitest";
import fs from "fs";
import os from "os";
import path from "path";
import { TradeSimulator } from "../src/simulation/trade-simulator.js";
import { readJournalEntries, summarizeJournal } from "../src/simulation/trade-journal.js";
import { tradingSessionDate } from "../src/simulation/sim-time.js";

describe("trade-journal", () => {
  let dataDir: string;

  beforeEach(() => {
    dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "ib-journal-"));
  });

  afterEach(() => {
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  it("appends journal row on close with R-multiple", () => {
    const sim = new TradeSimulator({
      dataDir,
      profile: { accountEquityUsd: 3500, maxConcurrentOpenPositions: 1, maxTradesPerDay: 5 },
      timezone: "America/New_York",
    });
    const placed = sim.placeSimulatedOrder({
      symbol: "TEST",
      action: "BUY",
      entryPrice: 10,
      stopPrice: 9,
      targetPrice: 12,
      setup: "hod_continuation",
    });
    expect(placed.trade?.id).toBeDefined();
    sim.closePosition(placed.trade!.id, 12, "closed_target");

    const entries = readJournalEntries(dataDir);
    expect(entries).toHaveLength(1);
    expect(entries[0].rMultiple).toBe(2);
    expect(entries[0].closedAtLocal).toMatch(/202/);
    expect(entries[0].sessionDate).toBe(tradingSessionDate("America/New_York"));
  });

  it("summarizeJournal aggregates by setup", () => {
    const sim = new TradeSimulator({ dataDir, profile: { maxTradesPerDay: 10, maxConcurrentOpenPositions: 1 } });
    for (const target of [11, 9]) {
      const p = sim.placeSimulatedOrder({
        symbol: "T",
        action: "BUY",
        entryPrice: 10,
        stopPrice: 9,
        targetPrice: 12,
        setup: "vwap_reclaim",
      });
      sim.closePosition(p.trade!.id, target, target >= 10 ? "closed_target" : "closed_stop");
    }
    const summary = summarizeJournal(readJournalEntries(dataDir));
    expect(summary.tradeCount).toBe(2);
    expect((summary.bySetup as Record<string, { trades: number }>).vwap_reclaim.trades).toBe(2);
  });
});
