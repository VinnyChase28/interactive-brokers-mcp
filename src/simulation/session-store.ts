import fs from "fs";
import path from "path";
import type { SimulatedTrade, SimulationSession } from "./types.js";
import { nowIsoUtc, tradingSessionDate } from "./sim-time.js";

export class SessionStore {
  private readonly sessionFilePath: string;
  readonly sessionDate: string;
  readonly timezone: string;

  constructor(dataDir: string, options?: { sessionDate?: string; timezone?: string }) {
    this.timezone = options?.timezone?.trim() || "America/New_York";
    this.sessionDate = options?.sessionDate ?? tradingSessionDate(this.timezone);
    fs.mkdirSync(dataDir, { recursive: true });
    this.sessionFilePath = path.join(dataDir, `session-${this.sessionDate}.json`);
  }

  load(): SimulationSession | null {
    if (!fs.existsSync(this.sessionFilePath)) {
      return null;
    }
    const raw = fs.readFileSync(this.sessionFilePath, "utf8");
    return JSON.parse(raw) as SimulationSession;
  }

  save(session: SimulationSession): void {
    session.updatedAt = nowIsoUtc();
    session.timezone = session.timezone || this.timezone;
    session.sessionDate = session.sessionDate || this.sessionDate;
    fs.writeFileSync(this.sessionFilePath, JSON.stringify(session, null, 2));
  }

  getFilePath(): string {
    return this.sessionFilePath;
  }
}

export function createEmptySession(
  sessionDate: string,
  profileSnapshot: SimulationSession["riskProfile"],
  timezone: string,
): SimulationSession {
  const now = nowIsoUtc();
  return {
    sessionDate,
    timezone,
    startedAt: now,
    updatedAt: now,
    riskProfile: profileSnapshot,
    trades: [],
    dailyRealizedPnl: 0,
  };
}

export function findOpenTrade(
  session: SimulationSession,
  symbol: string,
): SimulatedTrade | undefined {
  return session.trades.find(
    (t) => t.symbol.toUpperCase() === symbol.toUpperCase() && t.status === "open",
  );
}
