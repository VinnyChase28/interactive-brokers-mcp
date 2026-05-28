import axios from "axios";
import https from "https";

// Extract configuration from arguments
const args = process.argv.slice(2);
const host = args[0] || "127.0.0.1";
const port = Number(args[1]) || 5000;
const sessionCookieHeader = process.env.IB_TICKLER_COOKIE_HEADER || "";
const maxConsecutiveFailures = Math.max(
  1,
  parseInt(process.env.IB_TICKLER_MAX_CONSECUTIVE_FAILURES || "5", 10),
);

const baseUrl = `https://${host}:${port}/v1/api`;

const client = axios.create({
  baseURL: baseUrl,
  timeout: 15000,
  httpsAgent: new https.Agent({
    rejectUnauthorized: false,
  }),
  headers: sessionCookieHeader ? { Cookie: sessionCookieHeader } : undefined,
});

function isStatusAuthenticated(status: unknown): boolean {
  if (!status || typeof status !== "object") {
    return false;
  }
  const statusObj = status as { established?: boolean; authenticated?: boolean; connected?: boolean };
  if (statusObj.established === true) {
    return true;
  }
  return statusObj.authenticated === true && statusObj.connected !== false;
}

async function checkAndTickle(): Promise<boolean> {
  try {
    const tickleResponse = await client.post("/tickle").catch(async (error) => {
      if (error?.response?.status === 404 || error?.response?.status === 405) {
        return client.get("/tickle");
      }
      throw error;
    });

    const authStatus = tickleResponse.data?.iserver?.authStatus;
    if (authStatus && !isStatusAuthenticated(authStatus)) {
      console.log(`[TICKLER] Tickle returned unauthenticated status.`);
      return false;
    }

    const statusResponse = await client.get("/iserver/auth/status");
    if (!isStatusAuthenticated(statusResponse.data)) {
      console.log(`[TICKLER] Auth status check returned unauthenticated.`);
      return false;
    }

    return true;
  } catch (error: unknown) {
    const err = error as { message?: string; response?: { status?: number } };
    const status = err?.response?.status;
    console.error(
      `[TICKLER] Connection/request error (${status ?? "no-status"}):`,
      err?.message || String(error),
    );
    return false;
  }
}

let consecutiveFailures = 0;

function recordFailure(): void {
  consecutiveFailures += 1;
  console.log(
    `[TICKLER] Consecutive failure ${consecutiveFailures}/${maxConsecutiveFailures} (will exit at limit)`,
  );
}

function recordSuccess(): void {
  if (consecutiveFailures > 0) {
    console.log(`[TICKLER] Session healthy again after ${consecutiveFailures} failure(s)`);
  }
  consecutiveFailures = 0;
}

async function tickleOnce(): Promise<void> {
  const ok = await checkAndTickle();
  if (ok) {
    recordSuccess();
    return;
  }
  recordFailure();
  if (consecutiveFailures >= maxConsecutiveFailures) {
    console.log(`[TICKLER] Max consecutive failures reached. Exiting tickler.`);
    process.exit(0);
  }
}

async function run() {
  console.log(
    `[TICKLER] Started for ${host}:${port} (PID: ${process.pid}, maxFailures=${maxConsecutiveFailures})`,
  );

  await tickleOnce();

  const interval = setInterval(async () => {
    await tickleOnce();
  }, 30000);

  process.on("SIGTERM", () => {
    clearInterval(interval);
    process.exit(0);
  });
}

run().catch((err) => {
  console.error("[TICKLER] Fatal error in run loop:", err);
  process.exit(1);
});
