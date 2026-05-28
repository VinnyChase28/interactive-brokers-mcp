export const STRATEGY_DISCLAIMER =
  "Not financial advice. Playbooks are reference only; edge comes from execution, risk control, and whether the setup is actually present.";

export const CATALOG_VERSION = "1.0.0";

export type StrategyCategory =
  | "trend"
  | "mean_reversion"
  | "liquidity_traps"
  | "scalping"
  | "news_reaction"
  | "psychological"
  | "options_context"
  | "extended_hours";

export type StrategyDirection = "long" | "short" | "either";

export type SmallAccountFit = "high" | "medium" | "low";

export type StrategyAttribution =
  | "community"
  | "market_wizards"
  | "al_brooks"
  | "raschke"
  | "hougaard"
  | "linda_raschke"
  | "mixed";

export interface StrategyDefinition {
  id: string;
  label: string;
  category: StrategyCategory;
  direction: StrategyDirection;
  timeframes: string[];
  criteria: string;
  entryHints: string[];
  stopHints: string[];
  targetHints: string[];
  dataRequirements: string[];
  smallAccountFit: SmallAccountFit;
  smallAccountNote: string;
  attribution: StrategyAttribution;
}

export interface StrategyListFilter {
  category?: StrategyCategory;
  direction?: StrategyDirection;
  smallAccountFit?: SmallAccountFit;
  dataRequirement?: string;
}

export interface StrategyListItem {
  id: string;
  label: string;
  category: StrategyCategory;
  direction: StrategyDirection;
  smallAccountFit: SmallAccountFit;
}

const CATALOG: StrategyDefinition[] = [
  {
    id: "ema_momentum_cross",
    label: "EMA / momentum cross (HTF bias)",
    category: "trend",
    direction: "either",
    timeframes: ["1h", "5m", "1m"],
    criteria:
      "Use 100 EMA on 1H for bias; trade only in that direction on 1m or 5m. High-timeframe bias is king—do not fight the 1H trend.",
    entryHints: [
      "Confirm 1H price respects 100 EMA side you want to trade.",
      "Enter on 1m/5m pullback in trend direction, not counter-trend pops.",
    ],
    stopHints: ["Stop beyond pullback swing or 1m structure break against bias."],
    targetHints: ["Prior swing high/low or 2R; trail if trend accelerates."],
    dataRequirements: ["intraday_bars", "vwap"],
    smallAccountFit: "high",
    smallAccountNote: "Clear rules; works with tight stops if sized by 1% risk.",
    attribution: "mixed",
  },
  {
    id: "vwap_bounce_smart",
    label: "VWAP bounce (smart)",
    category: "trend",
    direction: "long",
    timeframes: ["5m", "1m"],
    criteria:
      "Do not buy the first VWAP touch—that is often retail. Wait for a long wick, high volume, and no follow-through; that is when responsive buying may appear.",
    entryHints: [
      "First touch of VWAP: observe only.",
      "Enter on reclaim after wick + volume dries up on the sell side.",
    ],
    stopHints: ["Below VWAP wick low or session low of the test."],
    targetHints: ["HOD, opening range high, or 2R."],
    dataRequirements: ["vwap", "intraday_bars", "volume"],
    smallAccountFit: "high",
    smallAccountNote: "Fits small size if stop is under the wick.",
    attribution: "al_brooks",
  },
  {
    id: "vwap_reclaim",
    label: "VWAP reclaim (long)",
    category: "trend",
    direction: "long",
    timeframes: ["5m", "15m"],
    criteria:
      "Pullback to VWAP in an uptrend, hold, and push; stop below VWAP or pullback low; target prior HOD or 2R.",
    entryHints: ["Trend day or strong sector; price holds VWAP on retest."],
    stopHints: ["Below VWAP or last 5m higher low."],
    targetHints: ["HOD or 2:1 from entry."],
    dataRequirements: ["vwap", "intraday_bars"],
    smallAccountFit: "high",
    smallAccountNote: "Core small-account continuation setup.",
    attribution: "community",
  },
  {
    id: "first_hour_trend_lock",
    label: "First hour trend lock",
    category: "trend",
    direction: "either",
    timeframes: ["5m", "15m", "30m"],
    criteria:
      "Whatever the stock establishes in the first 30–60 minutes, trade with it—not against it. Treat early range as the session bias.",
    entryHints: [
      "Mark first-hour high/low; trade breaks or retests in direction of dominant move.",
    ],
    stopHints: ["Other side of first-hour range or VWAP."],
    targetHints: ["Measured move of first-hour range or HOD/LOD extension."],
    dataRequirements: ["intraday_bars", "vwap"],
    smallAccountFit: "high",
    smallAccountNote: "Simple bias filter; limits overtrading reversals.",
    attribution: "market_wizards",
  },
  {
    id: "hod_continuation",
    label: "HOD continuation (long)",
    category: "trend",
    direction: "long",
    timeframes: ["5m", "1m"],
    criteria:
      "Green day, price within ~2% of session high, above VWAP, higher lows on 5m; avoid names fading hard from HOD.",
    entryHints: ["Enter on 5m higher low near HOD; confirm vs SPY/sector."],
    stopHints: ["Under last 5m swing low or VWAP."],
    targetHints: ["New HOD or 2R."],
    dataRequirements: ["intraday_bars", "vwap"],
    smallAccountFit: "high",
    smallAccountNote: "Afternoon continuation filter for small accounts.",
    attribution: "community",
  },
  {
    id: "opening_range_break",
    label: "Opening range break (long)",
    category: "trend",
    direction: "long",
    timeframes: ["5m", "1m"],
    criteria:
      "Break above opening-range high with volume; stop inside range or below OR low; target 2R or next liquidity.",
    entryHints: ["Define OR (e.g. first 5–15m); enter on break + hold."],
    stopHints: ["Mid-range or OR low."],
    targetHints: ["2R or prior day high."],
    dataRequirements: ["intraday_bars", "volume"],
    smallAccountFit: "high",
    smallAccountNote: "One clear setup per day possible.",
    attribution: "raschke",
  },
  {
    id: "broken_parabolic_short",
    label: "Broken parabolic short",
    category: "mean_reversion",
    direction: "short",
    timeframes: ["1m"],
    criteria:
      "After 5+ straight green 1m candles, first red engulfing candle triggers short bias—vertical moves mean revert.",
    entryHints: ["Wait for engulfing close; do not front-run the top."],
    stopHints: ["Above parabolic high / engulfing high."],
    targetHints: ["VWAP or 50% of extension; scale partials."],
    dataRequirements: ["intraday_bars", "volume"],
    smallAccountFit: "medium",
    smallAccountNote: "Needs sim short support; halts/gaps risky on low floats.",
    attribution: "community",
  },
  {
    id: "fake_halt_trap_short",
    label: "Fake halt trap short",
    category: "mean_reversion",
    direction: "short",
    timeframes: ["1m"],
    criteria:
      "Stock spikes as if heading to halt but does not halt—often a rug pull. Short bias after failure to halt and roll.",
    entryHints: ["Confirm no halt; enter on break of spike candle low."],
    stopHints: ["Above spike high."],
    targetHints: ["VWAP or prior consolidation."],
    dataRequirements: ["intraday_bars", "news", "halt_status"],
    smallAccountFit: "low",
    smallAccountNote: "Borrow/halts/locate issues; dangerous for ~$3.5k.",
    attribution: "community",
  },
  {
    id: "rsi_exhaustion_reversal",
    label: "RSI exhaustion reversal",
    category: "mean_reversion",
    direction: "either",
    timeframes: ["2m", "5m"],
    criteria:
      "RSI 90+ (or sub-10) without meaningful pullback; first 2m reversal candle triggers rubber-band trade.",
    entryHints: ["RSI extreme + reversal candle in direction of fade."],
    stopHints: ["Beyond reversal candle extreme."],
    targetHints: ["Mean (VWAP / 20EMA) or 2R."],
    dataRequirements: ["intraday_bars", "rsi"],
    smallAccountFit: "medium",
    smallAccountNote: "Needs reliable RSI on your platform; simulator long-only limits shorts.",
    attribution: "community",
  },
  {
    id: "stop_loss_hunting_reversal",
    label: "Stop-loss hunting reversal",
    category: "liquidity_traps",
    direction: "either",
    timeframes: ["5m", "15m"],
    criteria:
      "Fake break past prior day high/low where retail stops cluster; sharp reversal back inside range.",
    entryHints: ["Mark PDH/PDL; wait for sweep and reclaim of level."],
    stopHints: ["Beyond sweep wick."],
    targetHints: ["Opposite side of range or mid-range."],
    dataRequirements: ["intraday_bars", "prior_day_levels"],
    smallAccountFit: "medium",
    smallAccountNote: "Discretionary; needs clean level definition.",
    attribution: "al_brooks",
  },
  {
    id: "market_maker_refill_zones",
    label: "Market maker refill zones",
    category: "liquidity_traps",
    direction: "either",
    timeframes: ["1m", "5m"],
    criteria:
      "Slow grind then volume spike with little price progress—large player filling. Trade with refill direction.",
    entryHints: ["Identify absorption zone; enter on break in direction of refill."],
    stopHints: ["Other side of absorption zone."],
    targetHints: ["Next liquidity pocket."],
    dataRequirements: ["level2", "volume", "intraday_bars"],
    smallAccountFit: "low",
    smallAccountNote: "Level 2 skill; hard to verify without DOM.",
    attribution: "community",
  },
  {
    id: "dark_pool_footprints",
    label: "Dark pool footprints",
    category: "liquidity_traps",
    direction: "either",
    timeframes: ["15m", "1h", "1d"],
    criteria:
      "Large off-lit prints suggest institutional interest; real move may follow when lit market catches up.",
    entryHints: ["Track significant DP levels; trade toward/away per print bias."],
    stopHints: ["Beyond DP level cluster."],
    targetHints: ["Next DP level or structural target."],
    dataRequirements: ["dark_pool", "volume"],
    smallAccountFit: "low",
    smallAccountNote: "Data subscription cost; not MCP-snapshot friendly.",
    attribution: "community",
  },
  {
    id: "one_min_rip_dip",
    label: "1-min rip & dip",
    category: "scalping",
    direction: "long",
    timeframes: ["1m"],
    criteria:
      "First 1m candle breaks premarket high; next candle dips then reclaims—that reclaim is the long trigger.",
    entryHints: ["PM high break; enter on reclaim of dip low after first red 1m."],
    stopHints: ["Below dip low."],
    targetHints: ["Quick scalp to HOD or fixed R multiple."],
    dataRequirements: ["premarket", "intraday_bars"],
    smallAccountFit: "medium",
    smallAccountNote: "Fast execution; commissions matter on $3.5k.",
    attribution: "community",
  },
  {
    id: "big_bid_scalping",
    label: "Big bid scalping",
    category: "scalping",
    direction: "long",
    timeframes: ["1m"],
    criteria:
      "Large hidden or displayed bid on Level 2; buy just in front and scalp the bounce—best in liquid low floats.",
    entryHints: ["Bid holds size through tests; enter above bid, exit into pop."],
    stopHints: ["Bid pulls or price loses bid level."],
    targetHints: ["Few ticks to next offer wall."],
    dataRequirements: ["level2"],
    smallAccountFit: "low",
    smallAccountNote: "Requires L2 and fast fills; not for beginners.",
    attribution: "community",
  },
  {
    id: "options_chain_spoofing",
    label: "Options chain spoofing (stock lead)",
    category: "scalping",
    direction: "either",
    timeframes: ["1m", "5m"],
    criteria:
      "Large calls bought at the ask (or puts) can lead stock; watch chain for aggressive sweeps before equity move.",
    entryHints: ["Confirm stock + chain alignment; enter with equity momentum."],
    stopHints: ["Structure on underlying chart."],
    targetHints: ["Short-term liquidity level on stock."],
    dataRequirements: ["options_chain", "intraday_bars"],
    smallAccountFit: "low",
    smallAccountNote: "Options data not in IB MCP snapshot v1.",
    attribution: "community",
  },
  {
    id: "fomc_fade",
    label: "FOMC fade",
    category: "news_reaction",
    direction: "either",
    timeframes: ["5m", "15m"],
    criteria:
      "First sharp move after Fed minutes often overdone; fade after impulse stalls and reclaims VWAP or mid-range.",
    entryHints: ["Let initial spike complete; fade failed follow-through."],
    stopHints: ["Beyond impulse extreme."],
    targetHints: ["VWAP or pre-announcement mid."],
    dataRequirements: ["news", "vwap", "intraday_bars"],
    smallAccountFit: "medium",
    smallAccountNote: "Wide spreads/vol; reduce size.",
    attribution: "market_wizards",
  },
  {
    id: "earnings_overreaction_reversal",
    label: "Earnings overreaction reversal",
    category: "news_reaction",
    direction: "either",
    timeframes: ["5m", "1m"],
    criteria:
      "First 5 minutes after earnings often overreact; many names fade part of the gap as institutions digest.",
    entryHints: ["Wait 5–15m; trade fade only if volume supports reversal."],
    stopHints: ["Beyond opening spike extreme."],
    targetHints: ["Gap fill partial or VWAP."],
    dataRequirements: ["news", "intraday_bars", "volume"],
    smallAccountFit: "medium",
    smallAccountNote: "Gap risk; use smaller size.",
    attribution: "community",
  },
  {
    id: "merger_arbitrage_scalp",
    label: "Merger arbitrage scalp",
    category: "news_reaction",
    direction: "short",
    timeframes: ["1m", "5m"],
    criteria:
      "Deal announced at $X; trade above deal price tends to mean revert as arb caps premium.",
    entryHints: ["Confirm deal terms; short premium above cash price."],
    stopHints: ["Tight above deal + premium threshold."],
    targetHints: ["Deal price or fair spread."],
    dataRequirements: ["news"],
    smallAccountFit: "low",
    smallAccountNote: "Borrow/locate; deal break risk catastrophic.",
    attribution: "market_wizards",
  },
  {
    id: "bagholder_bounce",
    label: "Bagholder bounce",
    category: "psychological",
    direction: "long",
    timeframes: ["5m", "15m"],
    criteria:
      "Large gap down; after flush, first sustained bounce—trapped longs sell into strength.",
    entryHints: ["Wait for capitulation volume then higher low; enter on push."],
    stopHints: ["Below bounce low / LOD."],
    targetHints: ["VWAP or gap midpoint."],
    dataRequirements: ["intraday_bars", "volume"],
    smallAccountFit: "medium",
    smallAccountNote: "Catch falling knife risk—size down.",
    attribution: "community",
  },
  {
    id: "retail_fakeouts",
    label: "Retail fakeouts",
    category: "psychological",
    direction: "either",
    timeframes: ["5m", "15m"],
    criteria:
      "Textbook bull flag often sees fake breakdown first, then real move—MMs trade against obvious patterns.",
    entryHints: ["Let fake break fail; enter on reclaim of pattern."],
    stopHints: ["Below fake breakdown low (longs)."],
    targetHints: ["Measured move of flag or HOD."],
    dataRequirements: ["intraday_bars"],
    smallAccountFit: "high",
    smallAccountNote: "Pattern + patience; fits discretionary sim.",
    attribution: "al_brooks",
  },
  {
    id: "nine_forty_five_reversal",
    label: "9:45 AM reversal",
    category: "psychological",
    direction: "either",
    timeframes: ["5m", "15m"],
    criteria:
      "First 15 minutes often noisy; around 9:45 ET trend or reversal against open drive becomes clearer.",
    entryHints: ["Note 9:30–9:45 range; trade break or fade of open drive post-9:45."],
    stopHints: ["Other side of 9:30–9:45 range."],
    targetHints: ["Morning trend extension or VWAP."],
    dataRequirements: ["intraday_bars"],
    smallAccountFit: "high",
    smallAccountNote: "Time-based rule easy to journal in sim.",
    attribution: "community",
  },
  {
    id: "gamma_squeeze_ignition",
    label: "Gamma squeeze ignition",
    category: "options_context",
    direction: "long",
    timeframes: ["1m", "5m"],
    criteria:
      "Sudden OTM call buying forces dealer hedging; stock can accelerate—trade with momentum, not early fade.",
    entryHints: ["Confirm call sweeps + rising stock; enter on first pullback."],
    stopHints: ["Below pullback low."],
    targetHints: ["Next strike magnet or HOD."],
    dataRequirements: ["options_chain", "gamma", "intraday_bars"],
    smallAccountFit: "low",
    smallAccountNote: "Options analytics required; high vol.",
    attribution: "community",
  },
  {
    id: "max_pain_friday_fade",
    label: "Max pain Friday fade",
    category: "options_context",
    direction: "either",
    timeframes: ["15m", "1h"],
    criteria:
      "Into expiry, price may gravitate toward max pain; mean reversion vs extreme moves on OPEX Fridays.",
    entryHints: ["Know max pain strike; fade extensions away from it late day."],
    stopHints: ["Beyond extension wick."],
    targetHints: ["Max pain zone."],
    dataRequirements: ["options_chain", "max_pain"],
    smallAccountFit: "low",
    smallAccountNote: "Weekly options data; not snapshot-only.",
    attribution: "community",
  },
  {
    id: "open_interest_fakeouts",
    label: "Open interest fakeouts",
    category: "options_context",
    direction: "either",
    timeframes: ["5m", "15m"],
    criteria:
      "Break of large OI strike often fakes first; MMs pin then release—wait for reclaim after fake break.",
    entryHints: ["Mark OI wall; trade failed break and reclaim."],
    stopHints: ["Beyond fake break wick."],
    targetHints: ["Next OI cluster or 2R."],
    dataRequirements: ["options_chain", "open_interest"],
    smallAccountFit: "low",
    smallAccountNote: "Needs OI by strike feed.",
    attribution: "community",
  },
  {
    id: "premarket_vwap_reclaim",
    label: "Premarket VWAP reclaim",
    category: "extended_hours",
    direction: "long",
    timeframes: ["premarket", "5m"],
    criteria:
      "Dip below premarket VWAP then reclaim with volume—algos often defend VWAP into cash open.",
    entryHints: ["PM VWAP reclaim + rising volume into 9:30."],
    stopHints: ["Below PM VWAP reclaim low."],
    targetHints: ["PM high or opening drive."],
    dataRequirements: ["premarket", "vwap", "volume"],
    smallAccountFit: "high",
    smallAccountNote: "Works on watchlist names you already track.",
    attribution: "community",
  },
  {
    id: "after_hours_liquidity_trap",
    label: "After-hours liquidity trap",
    category: "extended_hours",
    direction: "short",
    timeframes: ["after_hours"],
    criteria:
      "AH pump on thin volume often fades when liquidity returns—trap for late chasers.",
    entryHints: ["Identify thin AH ramp; short on loss of AH highs or at open fade."],
    stopHints: ["Above AH high."],
    targetHints: ["Cash close or VWAP at open."],
    dataRequirements: ["after_hours", "volume"],
    smallAccountFit: "medium",
    smallAccountNote: "AH spreads; sim may use next-day open as exit.",
    attribution: "community",
  },
  {
    id: "closing_bell_liquidity_grab",
    label: "Closing bell liquidity grab",
    category: "extended_hours",
    direction: "long",
    timeframes: ["1m", "5m"],
    criteria:
      "Sell into close then rip last 1–2 minutes—possible next-day positioning; long only with confirmation.",
    entryHints: ["Watch MOC imbalance; enter on last-minute reclaim if pattern repeats on ticker."],
    stopHints: ["Below last-minute dip low."],
    targetHints: ["Next morning gap or partial overnight hold (swing risk)."],
    dataRequirements: ["intraday_bars", "volume", "moc"],
    smallAccountFit: "medium",
    smallAccountNote: "Overnight gap risk—not pure day trade.",
    attribution: "community",
  },
];

const BY_ID = new Map(CATALOG.map((s) => [s.id, s]));

export function getAllStrategies(): StrategyDefinition[] {
  return [...CATALOG];
}

export function getStrategy(id: string): StrategyDefinition | null {
  return BY_ID.get(id) ?? null;
}

export function isValidStrategyId(id: string): boolean {
  return BY_ID.has(id);
}

export function listStrategies(filter?: StrategyListFilter): StrategyListItem[] {
  let items = CATALOG;
  if (filter?.category) {
    items = items.filter((s) => s.category === filter.category);
  }
  if (filter?.direction) {
    items = items.filter(
      (s) => s.direction === filter.direction || s.direction === "either",
    );
  }
  if (filter?.smallAccountFit) {
    items = items.filter((s) => s.smallAccountFit === filter.smallAccountFit);
  }
  if (filter?.dataRequirement) {
    const req = filter.dataRequirement.toLowerCase();
    items = items.filter((s) =>
      s.dataRequirements.some((d) => d.toLowerCase() === req),
    );
  }
  return items.map((s) => ({
    id: s.id,
    label: s.label,
    category: s.category,
    direction: s.direction,
    smallAccountFit: s.smallAccountFit,
  }));
}

export function getCategorySummary(): Record<StrategyCategory, number> {
  const summary = {} as Record<StrategyCategory, number>;
  for (const s of CATALOG) {
    summary[s.category] = (summary[s.category] ?? 0) + 1;
  }
  return summary;
}

export const RECOMMENDED_SMALL_ACCOUNT_SETUP_IDS = [
  "hod_continuation",
  "vwap_reclaim",
  "vwap_bounce_smart",
  "opening_range_break",
  "first_hour_trend_lock",
  "premarket_vwap_reclaim",
  "nine_forty_five_reversal",
  "retail_fakeouts",
  "ema_momentum_cross",
] as const;

export function getRecommendedSmallAccountStrategies(): StrategyListItem[] {
  return RECOMMENDED_SMALL_ACCOUNT_SETUP_IDS.map((id) => {
    const s = getStrategy(id)!;
    return {
      id: s.id,
      label: s.label,
      category: s.category,
      direction: s.direction,
      smallAccountFit: s.smallAccountFit,
    };
  });
}
