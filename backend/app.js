"use strict";

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { frontendOrigin, isDev } = require("./config/env");
const { requestLogger } = require("./middleware/requestLogger");
const { errorHandler } = require("./middleware/errorHandler");
const apiRouter = require("./routes/index");

const app = express();

// ── CORS ──────────────────────────────────────────────────────────────────────
function corsOrigin(origin, callback) {
  if (!origin) return callback(null, true);
  if (isDev && /^http:\/\/localhost(:\d+)?$/.test(origin)) return callback(null, true);
  if (origin === frontendOrigin) return callback(null, true);
  callback(new Error(`CORS: origin '${origin}' not allowed.`));
}

// ── Rate Limiters ─────────────────────────────────────────────────────────────
// Scan endpoint: 10 scans per 15 minutes per IP (cloning repos is expensive)
const scanLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many scans from this IP. Please wait 15 minutes before scanning again." }
});

// AI explain endpoint: 30 requests per 10 minutes per IP
const aiLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many AI explanation requests. Please wait a moment." }
});

// General API: 200 requests per minute per IP
const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests. Please slow down." }
});

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(helmet());
app.use(
  cors({
    origin: corsOrigin,
    methods: ["GET", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type"],
    credentials: false,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(requestLogger);
app.use("/api", generalLimiter);

// ── Routes ────────────────────────────────────────────────────────────────────
app.use("/api", apiRouter);

// Serve static frontend assets in production if built
const path = require("node:path");
const fs = require("node:fs");
const distPath = path.join(__dirname, "../frontend/dist");
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get(/.*/, (req, res, next) => {
    if (req.path.startsWith("/api")) return next();
    res.sendFile(path.join(distPath, "index.html"));
  });
}

// Attach specific limiters to heavy routes
app.use("/api/scan", scanLimiter);
app.use("/api/explain", aiLimiter);

// ── 404 catch-all ─────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ message: "Route not found." });
});

// ── Global error handler (must be last) ───────────────────────────────────────
app.use(errorHandler);

module.exports = app;
