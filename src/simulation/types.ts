import type { RiskProfile } from "./risk-profile.js";

export type SimSide = "BUY" | "SELL";
export type SimOrderType = "MKT" | "LMT" | "STP";
export type SimTradeStatus =
  | "open"
  | "closed_stop"
  | "closed_target"
  | "closed_manual";

export interface SimulatedTrade {
  id: string;
  symbol: string;
  exchange?: string;
  side: SimSide;
  orderType: SimOrderType;
  quantity: number;
  entryPrice: number;
  stopPrice: number;
  targetPrice: number;
  status: SimTradeStatus;
  setup?: string;
  notes?: string;
  openedAt: string;
  closedAt?: string;
  exitPrice?: number;
  realizedPnl?: number;
  plannedRiskDollars: number;
  plannedRewardDollars: number;
  rewardRiskRatio: number;
}

export interface SimulationSession {
  sessionDate: string;
  timezone: string;
  startedAt: string;
  updatedAt: string;
  riskProfile: RiskProfile;
  trades: SimulatedTrade[];
  dailyRealizedPnl: number;
}

export interface TradePlanInput {
  symbol: string;
  action: SimSide;
  entryPrice: number;
  stopPrice: number;
  targetPrice: number;
  quantity?: number;
  exchange?: string;
  setup?: string;
  notes?: string;
}

export interface TradePlanResult {
  approved: boolean;
  rejections: string[];
  warnings: string[];
  quantity: number;
  entryPrice: number;
  stopPrice: number;
  targetPrice: number;
  riskPerShare: number;
  plannedRiskDollars: number;
  plannedRewardDollars: number;
  rewardRiskRatio: number;
  notionalUsd: number;
  riskProfile: RiskProfile;
  setupId?: string;
  strategyLabel?: string;
  strategyCategory?: string;
  strategyDirection?: string;
}

export interface SimulatedOrderStub {
  simulated: true;
  orderId: string;
  tradeId: string;
  status: "Filled";
  message: string;
  ibkrShape: {
    orders: Array<{
      id: string;
      orderId: string;
      conid: null;
      ticker: string;
      side: SimSide;
      orderType: SimOrderType;
      quantity: number;
      price?: number;
      auxPrice?: number;
      status: string;
    }>;
  };
}
