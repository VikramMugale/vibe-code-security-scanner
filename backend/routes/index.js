"use strict";

const { Router } = require("express");
const scanRouter    = require("./scan.routes");
const reportsRouter = require("./reports.routes");
const explainRouter = require("./explain.routes");

const router = Router();

// Health check — intentionally kept in the router index so it is
// visible alongside the other API routes.
router.get("/health", (_req, res) => {
  res.json({ ok: true, service: "vibe-code-security-scanner" });
});

router.use("/scan",    scanRouter);
router.use("/reports", reportsRouter);
router.use("/explain", explainRouter);

module.exports = router;
