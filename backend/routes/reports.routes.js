"use strict";

const { Router } = require("express");
const {
  listReports,
  getReportById,
  getReportSarif,
  deleteReportById,
} = require("../controllers/reports.controller");

const router = Router();

// GET /api/reports
router.get("/", listReports);

// GET /api/reports/:id
router.get("/:id", getReportById);

// GET /api/reports/:id/sarif
router.get("/:id/sarif", getReportSarif);

// DELETE /api/reports/:id
router.delete("/:id", deleteReportById);

module.exports = router;
