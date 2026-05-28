export interface RiskProfile {
  accountEquityUsd: number;
  riskPerTradePct: number;
  dailyMaxLossPct: number;
  minRewardRiskRatio: number;
  maxTradesPerDay: number;
  maxConcurrentOpenPositions: number;
  maxPositionPctOfEquity: number;
}

export const DEFAULT_RISK_PROFILE: RiskProfile = {
  accountEquityUsd: 3500,
  riskPerTradePct: 1,
  dailyMaxLossPct: 3,
  minRewardRiskRatio: 2,
  maxTradesPerDay: 3,
  maxConcurrentOpenPositions: 1,
  maxPositionPctOfEquity: 100,
};

import {
  CATALOG_VERSION,
  STRATEGY_DISCLAIMER,
  getCategorySummary,
  getRecommendedSmallAccountStrategies,
  getAllStrategies,
} from "./strategy-catalog.js";

export const SMALL_ACCOUNT_STRATEGY_NOTES = {
  source:
    "Synthesized from common Reddit / day-trading education themes (1% rule, daily max loss, 2:1 R:R, PDT awareness). Not financial advice.",
  disclaimer: STRATEGY_DISCLAIMER,
  catalogVersion: CATALOG_VERSION,
  strategyCount: getAllStrategies().length,
  categories: getCategorySummary(),
  catalogTools: {
    list: "simulation_list_strategies",
    detail: "simulation_get_strategy",
  },
  rules: [
    "Risk at most 1% of equity per trade ($35 on a $3,500 account).",
    "Hard daily loss cap ~3% of equity (~$105); stop trading when hit.",
    "Every trade needs a stop before entry; size shares as: risk$ / |entry − stop|.",
    "Minimum 2:1 reward-to-risk (target distance ≥ 2× stop distance).",
    "Max ~3 round-trip day trades per 5 days on margin under $25k (PDT); prefer cash account or swing if limited.",
    "Tag each sim trade with a catalog setup id — use simulation_get_strategy before planning.",
    "After 2 consecutive losers or −2R daily, cool off 15–30 minutes.",
    "Afternoon continuation: only names still near HOD with higher lows; avoid heavy fade from highs.",
  ],
  recommendedSetupIds: getRecommendedSmallAccountStrategies().map((s) => s.id),
  recommendedSetups: getRecommendedSmallAccountStrategies(),
};

export function resolveRiskProfile(overrides?: Partial<RiskProfile>): RiskProfile {
  const profile = { ...DEFAULT_RISK_PROFILE };
  if (!overrides) {
    return profile;
  }
  for (const key of Object.keys(overrides) as (keyof RiskProfile)[]) {
    const value = overrides[key];
    if (value !== undefined) {
      profile[key] = value;
    }
  }
  return profile;
}

/** Env-driven profile; learning mode raises trade caps for sim statistics. */
export function resolveRiskProfileFromEnv(env: {
  IB_SIM_ACCOUNT_EQUITY?: number;
  IB_SIM_MAX_TRADES_PER_DAY?: number;
  IB_SIM_MAX_CONCURRENT_POSITIONS?: number;
  IB_SIM_LEARNING_MODE?: boolean;
}): RiskProfile {
  const learning = env.IB_SIM_LEARNING_MODE === true;
  return resolveRiskProfile({
    accountEquityUsd: env.IB_SIM_ACCOUNT_EQUITY,
    maxTradesPerDay:
      env.IB_SIM_MAX_TRADES_PER_DAY ?? (learning ? 15 : undefined),
    maxConcurrentOpenPositions:
      env.IB_SIM_MAX_CONCURRENT_POSITIONS ?? (learning ? 3 : undefined),
  });
}

export function maxRiskPerTradeDollars(profile: RiskProfile): number {
  return (profile.accountEquityUsd * profile.riskPerTradePct) / 100;
}

export function maxDailyLossDollars(profile: RiskProfile): number {
  return (profile.accountEquityUsd * profile.dailyMaxLossPct) / 100;
}
