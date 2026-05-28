import fs from "fs";
import path from "path";
import type { SimulatedTrade } from "./types.js";
import { formatInTradingTz } from "./sim-time.js";

export interface TradeJournalEntry {
  tradeId: string;
  sessionDate: string;
  symbol: string;
  setup: string;
  side: string;
  quantity: number;
  entryPrice: number;
  exitPrice: number;
  status: string;
  realizedPnl: number;
  plannedRiskDollars: number;
  rMultiple: number;
  openedAtUtc: string;
  closedAtUtc: string;
  openedAtLocal: string;
  closedAtLocal: string;
  notes?: string;
}

export function journalFilePath(dataDir: string): string {
  return path.join(dataDir, "trade-journal.jsonl");
}

export function appendJournalEntry(
  dataDir: string,
  sessionDate: string,
  trade: SimulatedTrade,
  timezone?: string,
): TradeJournalEntry {
  const exitPrice = trade.exitPrice ?? trade.entryPrice;
  const realized = trade.realizedPnl ?? 0;
  const plannedRisk = trade.plannedRiskDollars || 1;
  const entry: TradeJournalEntry = {
    tradeId: trade.id,
    sessionDate,
    symbol: trade.symbol,
    setup: trade.setup ?? "untagged",
    side: trade.side,
    quantity: trade.quantity,
    entryPrice: trade.entryPrice,
    exitPrice,
    status: trade.status,
    realizedPnl: round2(realized),
    plannedRiskDollars: round2(plannedRisk),
    rMultiple: round2(realized / plannedRisk),
    openedAtUtc: trade.openedAt,
    closedAtUtc: trade.closedAt ?? new Date().toISOString(),
    openedAtLocal: formatInTradingTz(trade.openedAt, timezone),
    closedAtLocal: formatInTradingTz(trade.closedAt ?? new Date().toISOString(), timezone),
    notes: trade.notes,
  };

  fs.mkdirSync(dataDir, { recursive: true });
  fs.appendFileSync(journalFilePath(dataDir), `${JSON.stringify(entry)}\n`, "utf8");
  return entry;
}

export function readJournalEntries(dataDir: string, limit = 500): TradeJournalEntry[] {
  const file = journalFilePath(dataDir);
  if (!fs.existsSync(file)) {
    return [];
  }
  const lines = fs.readFileSync(file, "utf8").trim().split("\n").filter(Boolean);
  const slice = lines.length > limit ? lines.slice(-limit) : lines;
  return slice.map((line) => JSON.parse(line) as TradeJournalEntry);
}

export function summarizeJournal(entries: TradeJournalEntry[]): Record<string, unknown> {
  const closed = entries.filter((e) => e.realizedPnl !== undefined);
  const wins = closed.filter((e) => e.realizedPnl > 0);
  const losses = closed.filter((e) => e.realizedPnl < 0);
  const totalPnl = closed.reduce((s, e) => s + e.realizedPnl, 0);
  const totalR = closed.reduce((s, e) => s + e.rMultiple, 0);

  const bySetup: Record<
    string,
    { trades: number; wins: number; losses: number; pnl: number; avgR: number }
  > = {};
  for (const e of closed) {
    if (!bySetup[e.setup]) {
      bySetup[e.setup] = { trades: 0, wins: 0, losses: 0, pnl: 0, avgR: 0 };
    }
    const b = bySetup[e.setup];
    b.trades += 1;
    b.pnl += e.realizedPnl;
    b.avgR += e.rMultiple;
    if (e.realizedPnl > 0) {
      b.wins += 1;
    } else if (e.realizedPnl < 0) {
      b.losses += 1;
    }
  }
  for (const key of Object.keys(bySetup)) {
    const b = bySetup[key];
    b.pnl = round2(b.pnl);
    b.avgR = b.trades ? round2(b.avgR / b.trades) : 0;
  }

  const byDay: Record<string, number> = {};
  for (const e of closed) {
    byDay[e.sessionDate] = round2((byDay[e.sessionDate] ?? 0) + e.realizedPnl);
  }

  return {
    tradeCount: closed.length,
    wins: wins.length,
    losses: losses.length,
    breakeven: closed.length - wins.length - losses.length,
    winRate: closed.length ? round2((wins.length / closed.length) * 100) : null,
    totalRealizedPnl: round2(totalPnl),
    totalR: round2(totalR),
    avgRPerTrade: closed.length ? round2(totalR / closed.length) : null,
    bySetup,
    bySessionDate: byDay,
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
