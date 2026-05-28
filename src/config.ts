import { config as dotenvConfig } from "dotenv";

// Load environment variables
dotenvConfig();

export const config = {
  IB_GATEWAY_HOST: process.env.IB_GATEWAY_HOST || "localhost",
  IB_GATEWAY_PORT: parseInt(process.env.IB_GATEWAY_PORT || "5000"),
  IB_FORCE_STANDALONE_GATEWAY: process.env.IB_FORCE_STANDALONE_GATEWAY === "true",
  IB_ACCOUNT: process.env.IB_ACCOUNT || "",
  IB_PASSWORD: process.env.IB_PASSWORD || "",

  // Headless authentication configuration
  IB_USERNAME: process.env.IB_USERNAME || "",
  IB_PASSWORD_AUTH: process.env.IB_PASSWORD_AUTH || process.env.IB_PASSWORD || "",
  IB_AUTH_TIMEOUT: parseInt(process.env.IB_AUTH_TIMEOUT || "300000"),
  IB_AUTH_WAIT_SECONDS: parseInt(process.env.IB_AUTH_WAIT_SECONDS || "60"),
  IB_AUTH_POLL_SECONDS: parseInt(process.env.IB_AUTH_POLL_SECONDS || "5"),
  IB_HEADLESS_MODE: process.env.IB_HEADLESS_MODE === "true",

  // Paper trading configuration
  IB_PAPER_TRADING: process.env.IB_PAPER_TRADING === "true",

  // Read-only mode configuration
  IB_READ_ONLY_MODE: process.env.IB_READ_ONLY_MODE === "true",

  // Flex Query configuration
  IB_FLEX_TOKEN: process.env.IB_FLEX_TOKEN || "",

  IB_SIM_ACCOUNT_EQUITY: process.env.IB_SIM_ACCOUNT_EQUITY
    ? parseFloat(process.env.IB_SIM_ACCOUNT_EQUITY)
    : 3500,
  IB_SIM_DATA_DIR: process.env.IB_SIM_DATA_DIR || "",
  IB_SIM_TIMEZONE: process.env.IB_SIM_TIMEZONE || "America/New_York",
  IB_SIM_LEARNING_MODE: process.env.IB_SIM_LEARNING_MODE === "true",
  IB_SIM_MAX_TRADES_PER_DAY: process.env.IB_SIM_MAX_TRADES_PER_DAY
    ? parseInt(process.env.IB_SIM_MAX_TRADES_PER_DAY, 10)
    : undefined,
  IB_SIM_MAX_CONCURRENT_POSITIONS: process.env.IB_SIM_MAX_CONCURRENT_POSITIONS
    ? parseInt(process.env.IB_SIM_MAX_CONCURRENT_POSITIONS, 10)
    : undefined,

  IB_TICKLER_MAX_CONSECUTIVE_FAILURES: process.env.IB_TICKLER_MAX_CONSECUTIVE_FAILURES
    ? parseInt(process.env.IB_TICKLER_MAX_CONSECUTIVE_FAILURES, 10)
    : 5,

};
