const DEFAULT_TRADING_TIMEZONE = "America/New_York";

export function getTradingTimezone(explicit?: string): string {
  return explicit?.trim() || DEFAULT_TRADING_TIMEZONE;
}

/** Calendar date (YYYY-MM-DD) for the active trading session in the given timezone. */
export function tradingSessionDate(timezone?: string): string {
  const tz = getTradingTimezone(timezone);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function nowIsoUtc(): string {
  return new Date().toISOString();
}

/** Human-readable local time in the trading timezone (for journals). */
export function formatInTradingTz(isoUtc: string, timezone?: string): string {
  const tz = getTradingTimezone(timezone);
  return new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    dateStyle: "medium",
    timeStyle: "medium",
  }).format(new Date(isoUtc));
}
