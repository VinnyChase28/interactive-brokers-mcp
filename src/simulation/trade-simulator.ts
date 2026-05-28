import { randomUUID } from "crypto";
import {
  maxDailyLossDollars,
  maxRiskPerTradeDollars,
  resolveRiskProfile,
  type RiskProfile,
} from "./risk-profile.js";
import {
  createEmptySession,
  findOpenTrade,
  SessionStore,
} from "./session-store.js";
import { getStrategy, isValidStrategyId } from "./strategy-catalog.js";
import { appendJournalEntry, readJournalEntries, summarizeJournal } from "./trade-journal.js";
import { nowIsoUtc, tradingSessionDate } from "./sim-time.js";
import type {
  SimulatedOrderStub,
  SimulatedTrade,
  SimulationSession,
  TradePlanInput,
  TradePlanResult,
} from "./types.js";

export class TradeSimulator {
  private profile: RiskProfile;
  private store: SessionStore;
  private readonly dataDir: string;
  private readonly timezone: string;

  constructor(options: {
    dataDir: string;
    profile?: Partial<RiskProfile>;
    sessionDate?: string;
    timezone?: string;
  }) {
    this.dataDir = options.dataDir;
    this.timezone = options.timezone?.trim() || "America/New_York";
    this.profile = resolveRiskProfile(options.profile);
    this.store = new SessionStore(options.dataDir, {
      sessionDate: options.sessionDate,
      timezone: this.timezone,
    });
  }

  getRiskProfile(): RiskProfile {
    return { ...this.profile };
  }

  getSessionFilePath(): string {
    return this.store.getFilePath();
  }

  private loadOrCreateSession(): SimulationSession {
    const existing = this.store.load();
    const today = this.store.sessionDate;
    if (existing && existing.sessionDate === today) {
      if (!existing.timezone) {
        existing.timezone = this.timezone;
      }
      return existing;
    }
    const session = createEmptySession(today, { ...this.profile }, this.timezone);
    this.store.save(session);
    return session;
  }

  private finalizeClosedTrade(session: SimulationSession, trade: SimulatedTrade): void {
    appendJournalEntry(this.dataDir, session.sessionDate, trade, this.timezone);
  }

  getPerformanceHistory(limit = 200): Record<string, unknown> {
    const entries = readJournalEntries(this.dataDir, limit);
    return {
      journalFile: `${this.dataDir}/trade-journal.jsonl`,
      timezone: this.timezone,
      ...summarizeJournal(entries),
      recentTrades: entries.slice(-20).reverse(),
    };
  }

  planTrade(input: TradePlanInput): TradePlanResult {
    const rejections: string[] = [];
    const warnings: string[] = [];
    let setupId: string | undefined;
    let strategyLabel: string | undefined;
    let strategyCategory: string | undefined;
    let strategyDirection: string | undefined;

    if (input.setup?.trim()) {
      setupId = input.setup.trim();
      if (!isValidStrategyId(setupId)) {
        rejections.push(
          `Unknown setup id "${setupId}". Use simulation_list_strategies for valid ids.`,
        );
      } else {
        const strategy = getStrategy(setupId)!;
        strategyLabel = strategy.label;
        strategyCategory = strategy.category;
        strategyDirection = strategy.direction;
        if (strategy.direction === "short" && input.action === "BUY") {
          warnings.push(
            "Strategy is short-biased; simulator only fills long (BUY) legs today.",
          );
        }
      }
    }

    const entry = input.entryPrice;
    const stop = input.stopPrice;
    const target = input.targetPrice;

    if (input.action !== "BUY") {
      rejections.push("Simulation currently supports long (BUY) entries only.");
    }

    const riskPerShare = Math.abs(entry - stop);
    const rewardPerShare = Math.abs(target - entry);

    if (riskPerShare <= 0) {
      rejections.push("Stop must be a different price than entry.");
    }
    if (rewardPerShare <= 0) {
      rejections.push("Target must be on the profitable side of entry for a long.");
    }
    if (input.action === "BUY" && !(stop < entry && target > entry)) {
      rejections.push("Long trade requires stop below entry and target above entry.");
    }

    const maxRisk = maxRiskPerTradeDollars(this.profile);
    let quantity =
      input.quantity ??
      (riskPerShare > 0 ? Math.floor(maxRisk / riskPerShare) : 0);

    if (quantity < 1) {
      rejections.push(
        `Position size is 0 shares at ${this.profile.riskPerTradePct}% risk ($${maxRisk.toFixed(2)} / $${riskPerShare.toFixed(2)} per share). Widen stop or raise risk budget.`,
      );
      quantity = 0;
    }

    const plannedRiskDollars = quantity * riskPerShare;
    const plannedRewardDollars = quantity * rewardPerShare;
    const rewardRiskRatio =
      plannedRiskDollars > 0 ? plannedRewardDollars / plannedRiskDollars : 0;

    if (plannedRiskDollars > maxRisk + 0.01) {
      rejections.push(
        `Planned risk $${plannedRiskDollars.toFixed(2)} exceeds max $${maxRisk.toFixed(2)} (${this.profile.riskPerTradePct}% of equity).`,
      );
    }
    if (rewardRiskRatio + 1e-9 < this.profile.minRewardRiskRatio) {
      rejections.push(
        `Reward:risk ${rewardRiskRatio.toFixed(2)} is below minimum ${this.profile.minRewardRiskRatio}:1.`,
      );
    }

    const notionalUsd = quantity * entry;
    const maxNotional =
      (this.profile.accountEquityUsd * this.profile.maxPositionPctOfEquity) / 100;
    if (notionalUsd > maxNotional) {
      rejections.push(
        `Notional $${notionalUsd.toFixed(2)} exceeds max position notional $${maxNotional.toFixed(2)}.`,
      );
    }

    const session = this.loadOrCreateSession();
    const openCount = session.trades.filter((t) => t.status === "open").length;
    if (openCount >= this.profile.maxConcurrentOpenPositions) {
      rejections.push(
        `Already at max open positions (${this.profile.maxConcurrentOpenPositions}).`,
      );
    }

    const closedToday = session.trades.filter((t) => t.status !== "open").length;
    if (closedToday >= this.profile.maxTradesPerDay) {
      rejections.push(
        `Max trades per day (${this.profile.maxTradesPerDay}) already reached.`,
      );
    }

    const dailyCap = maxDailyLossDollars(this.profile);
    if (session.dailyRealizedPnl <= -dailyCap) {
      rejections.push(
        `Daily loss limit hit (realized ${session.dailyRealizedPnl.toFixed(2)}; cap -$${dailyCap.toFixed(2)}). Stop for the day.`,
      );
    }

    if (findOpenTrade(session, input.symbol)) {
      rejections.push(`Already have an open simulated position in ${input.symbol}.`);
    }

    return {
      approved: rejections.length === 0,
      rejections,
      warnings,
      quantity,
      entryPrice: entry,
      stopPrice: stop,
      targetPrice: target,
      riskPerShare,
      plannedRiskDollars,
      plannedRewardDollars,
      rewardRiskRatio,
      notionalUsd,
      riskProfile: { ...this.profile },
      setupId,
      strategyLabel,
      strategyCategory,
      strategyDirection,
    };
  }

  placeSimulatedOrder(
    input: TradePlanInput & { orderType?: "MKT" | "LMT" | "STP" },
  ): { plan: TradePlanResult; order?: SimulatedOrderStub; trade?: SimulatedTrade } {
    const plan = this.planTrade(input);
    if (!plan.approved) {
      return { plan };
    }

    const session = this.loadOrCreateSession();
    const trade: SimulatedTrade = {
      id: randomUUID(),
      symbol: input.symbol.toUpperCase(),
      exchange: input.exchange,
      side: input.action,
      orderType: input.orderType ?? "MKT",
      quantity: plan.quantity,
      entryPrice: plan.entryPrice,
      stopPrice: plan.stopPrice,
      targetPrice: plan.targetPrice,
      status: "open",
      setup: input.setup,
      notes: input.notes,
      openedAt: nowIsoUtc(),
      plannedRiskDollars: plan.plannedRiskDollars,
      plannedRewardDollars: plan.plannedRewardDollars,
      rewardRiskRatio: plan.rewardRiskRatio,
    };

    session.trades.push(trade);
    this.store.save(session);

    const orderId = `SIM-${trade.id.slice(0, 8)}`;
    const order: SimulatedOrderStub = {
      simulated: true,
      orderId,
      tradeId: trade.id,
      status: "Filled",
      message:
        "Simulated fill at entry — no IBKR order sent. Use simulation_session_summary at end of day.",
      ibkrShape: {
        orders: [
          {
            id: orderId,
            orderId,
            conid: null,
            ticker: trade.symbol,
            side: trade.side,
            orderType: trade.orderType,
            quantity: trade.quantity,
            price: trade.orderType === "LMT" ? trade.entryPrice : undefined,
            auxPrice: trade.orderType === "STP" ? trade.stopPrice : undefined,
            status: "Filled",
          },
        ],
      },
    };

    return { plan, order, trade };
  }

  closePosition(
    tradeId: string,
    exitPrice: number,
    reason: "closed_manual" | "closed_stop" | "closed_target" = "closed_manual",
  ): SimulatedTrade {
    const session = this.loadOrCreateSession();
    const trade = session.trades.find((t) => t.id === tradeId);
    if (!trade || trade.status !== "open") {
      throw new Error(`Open trade not found: ${tradeId}`);
    }

    trade.status = reason;
    trade.exitPrice = exitPrice;
    trade.closedAt = nowIsoUtc();
    trade.realizedPnl = (exitPrice - trade.entryPrice) * trade.quantity;

    session.dailyRealizedPnl += trade.realizedPnl;
    this.finalizeClosedTrade(session, trade);
    this.store.save(session);
    return trade;
  }

  markToMarket(
    marks: Record<string, number>,
  ): { updated: SimulatedTrade[]; closed: SimulatedTrade[] } {
    const session = this.loadOrCreateSession();
    const closed: SimulatedTrade[] = [];

    for (const trade of session.trades) {
      if (trade.status !== "open") {
        continue;
      }
      const last = marks[trade.symbol.toUpperCase()];
      if (last === undefined || Number.isNaN(last)) {
        continue;
      }

      if (last <= trade.stopPrice) {
        trade.status = "closed_stop";
        trade.exitPrice = trade.stopPrice;
        trade.closedAt = nowIsoUtc();
        trade.realizedPnl = (trade.exitPrice - trade.entryPrice) * trade.quantity;
        session.dailyRealizedPnl += trade.realizedPnl;
        this.finalizeClosedTrade(session, trade);
        closed.push(trade);
      } else if (last >= trade.targetPrice) {
        trade.status = "closed_target";
        trade.exitPrice = trade.targetPrice;
        trade.closedAt = nowIsoUtc();
        trade.realizedPnl = (trade.exitPrice - trade.entryPrice) * trade.quantity;
        session.dailyRealizedPnl += trade.realizedPnl;
        this.finalizeClosedTrade(session, trade);
        closed.push(trade);
      }
    }

    if (closed.length > 0) {
      this.store.save(session);
    }

    const open = session.trades.filter((t) => t.status === "open");
    return { updated: open, closed };
  }

  getSessionSummary(marks?: Record<string, number>): Record<string, unknown> {
    const session = this.loadOrCreateSession();
    let unrealizedPnl = 0;

    const openTrades = session.trades.filter((t) => t.status === "open");
    for (const t of openTrades) {
      const last = marks?.[t.symbol.toUpperCase()];
      if (last !== undefined) {
        unrealizedPnl += (last - t.entryPrice) * t.quantity;
      }
    }

    const closedTrades = session.trades.filter((t) => t.status !== "open");
    const wins = closedTrades.filter((t) => (t.realizedPnl ?? 0) > 0).length;
    const losses = closedTrades.filter((t) => (t.realizedPnl ?? 0) < 0).length;

    const totalPnl = session.dailyRealizedPnl + unrealizedPnl;
    const dailyCap = maxDailyLossDollars(this.profile);

    return {
      sessionDate: session.sessionDate,
      timezone: session.timezone,
      sessionFile: this.store.getFilePath(),
      journalFile: `${this.dataDir}/trade-journal.jsonl`,
      riskProfile: session.riskProfile,
      dailyRealizedPnl: round2(session.dailyRealizedPnl),
      unrealizedPnl: round2(unrealizedPnl),
      totalWouldBePnl: round2(totalPnl),
      percentOfEquity: round2((totalPnl / this.profile.accountEquityUsd) * 100),
      openPositions: openTrades.length,
      closedTrades: closedTrades.length,
      wins,
      losses,
      winRate: closedTrades.length
        ? round2((wins / closedTrades.length) * 100)
        : null,
      dailyLossLimitUsd: dailyCap,
      dailyLossLimitRemainingUsd: round2(
        dailyCap + session.dailyRealizedPnl,
      ),
      pnlBySetup: buildPnlBySetup(session.trades, marks),
      trades: session.trades,
      reviewHint:
        "totalWouldBePnl is realized + mark-to-market on open legs — use at end of session to see if the day would have been profitable.",
    };
  }

  resetSession(): SimulationSession {
    const today = tradingSessionDate(this.timezone);
    const session = createEmptySession(today, { ...this.profile }, this.timezone);
    this.store.save(session);
    return session;
  }
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function buildPnlBySetup(
  trades: SimulatedTrade[],
  marks?: Record<string, number>,
): Record<
  string,
  { realized: number; unrealized: number; trades: number; wins: number }
> {
  const out: Record<
    string,
    { realized: number; unrealized: number; trades: number; wins: number }
  > = {};

  for (const t of trades) {
    const key = t.setup?.trim() || "untagged";
    if (!out[key]) {
      out[key] = { realized: 0, unrealized: 0, trades: 0, wins: 0 };
    }
    out[key].trades += 1;

    if (t.status === "open") {
      const last = marks?.[t.symbol.toUpperCase()];
      if (last !== undefined) {
        out[key].unrealized += (last - t.entryPrice) * t.quantity;
      }
    } else {
      const pnl = t.realizedPnl ?? 0;
      out[key].realized += pnl;
      if (pnl > 0) {
        out[key].wins += 1;
      }
    }
  }

  for (const key of Object.keys(out)) {
    out[key].realized = round2(out[key].realized);
    out[key].unrealized = round2(out[key].unrealized);
  }
  return out;
}
