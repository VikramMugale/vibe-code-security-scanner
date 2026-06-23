"use strict";

require("dotenv").config();

const app = require("./app");
const { port } = require("./config/env");
const { connectDb } = require("./config/db");

// ── Unhandled error guards ────────────────────────────────────────────────────
process.on("uncaughtException", (err) => {
  console.error("\n[fatal] Uncaught exception:", err.message);
  console.error(err.stack);
  process.exit(1);
});

process.on("unhandledRejection", (reason) => {
  console.error("\n[fatal] Unhandled promise rejection:", reason);
  process.exit(1);
});

// ── Start HTTP server & Database ──────────────────────────────────────────────
(async () => {
  await connectDb();

  const server = app.listen(port, () => {
    console.log("");
    console.log("  \x1b[32m✓\x1b[0m  Vibe-Code Security Scanner");
    console.log(`  \x1b[36m→\x1b[0m  API running at \x1b[1mhttp://localhost:${port}\x1b[0m`);
    console.log("  \x1b[90m•\x1b[0m  Press Ctrl+C to stop\n");
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(`\n[error] Port ${port} is already in use.`);
      console.error(`        Kill the existing process or set a different PORT in .env\n`);
    } else {
      console.error("\n[error] Server failed to start:", err.message);
    }
    process.exit(1);
  });

  // ── Graceful shutdown ─────────────────────────────────────────────────────────
  function shutdown(signal) {
    console.log(`\n[server] ${signal} received — shutting down…`);
    server.close(() => {
      console.log("[server] All connections closed. Goodbye!\n");
      process.exit(0);
    });

    setTimeout(() => {
      console.error("[server] Force-exit after 8s timeout.");
      process.exit(1);
    }, 8000).unref();
  }

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT",  () => shutdown("SIGINT"));
})();
