#!/usr/bin/env node
/**
 * Place sim trades from a JSON plan file (stdin or path arg).
 * Usage: node scripts/place-ranked-sims.mjs plan.json
 */
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";
import { TradeSimulator } from "../dist/simulation/trade-simulator.js";

const dataDir =
  process.env.IB_SIM_DATA_DIR ||
  path.join(os.homedir(), ".interactive-brokers-mcp", "simulations");

const planPath = process.argv[2];
if (!planPath) {
  console.error("Usage: node scripts/place-ranked-sims.mjs <plan.json>");
  process.exit(1);
}

const plan = JSON.parse(fs.readFileSync(planPath, "utf8"));

const sim = new TradeSimulator({
  dataDir,
  profile: {
    accountEquityUsd: 3500,
    maxTradesPerDay: plan.maxTradesPerDay ?? 15,
    maxConcurrentOpenPositions: plan.maxConcurrentOpenPositions ?? 10,
  },
  timezone: "America/New_York",
});

const results = [];
for (const row of plan.trades) {
  const out = sim.placeSimulatedOrder({
    symbol: row.symbol,
    action: "BUY",
    entryPrice: row.entry,
    stopPrice: row.stop,
    targetPrice: row.target,
    setup: row.setup,
    notes: row.notes,
  });
  results.push({
    setup: row.setup,
    symbol: row.symbol,
    approved: out.plan.approved,
    rejections: out.plan.rejections,
    quantity: out.plan.quantity,
    tradeId: out.trade?.id,
  });
}

console.log(JSON.stringify({ sessionFile: sim.getSessionFilePath(), results }, null, 2));
