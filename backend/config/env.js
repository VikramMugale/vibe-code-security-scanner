"use strict";

/**
 * Centralised environment configuration.
 * Validates critical env vars at startup so the process fails fast
 * with a clear message instead of crashing mid-request.
 */

const port = Number(process.env.PORT) || 4100;
const frontendOrigin = process.env.FRONTEND_ORIGIN || "http://localhost:5173";
const nodeEnv = process.env.NODE_ENV || "development";

if (Number.isNaN(port) || port < 1 || port > 65535) {
  console.error("[config] Invalid PORT value:", process.env.PORT);
  process.exit(1);
}

module.exports = {
  port,
  frontendOrigin,
  nodeEnv,
  isDev: nodeEnv === "development",
};
