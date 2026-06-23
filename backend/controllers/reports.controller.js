"use strict";

const {
  getReport,
  listReports: listReportsFromStore,
  deleteReport: deleteReportFromStore,
} = require("../reports/reportStore");
const { reportToSarif } = require("../reports/sarif");

/**
 * GET /api/reports
 * Returns a list of the 20 most recent report summaries.
 */
async function listReports(req, res, next) {
  try {
    const reports = await listReportsFromStore();
    res.json({ reports });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/reports/:id
 * Returns the full report JSON for a given ID.
 */
async function getReportById(req, res, next) {
  try {
    const report = await getReport(req.params.id);

    if (!report) {
      return res.status(404).json({ message: "Report not found." });
    }

    res.json(report);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/reports/:id/sarif
 * Streams the SARIF representation of a report as a JSON attachment.
 */
async function getReportSarif(req, res, next) {
  try {
    const report = await getReport(req.params.id);

    if (!report) {
      return res.status(404).json({ message: "Report not found." });
    }

    const safeName = (report.source?.label || report.id).replace(
      /[^a-z0-9-_]+/gi,
      "-"
    );

    res.setHeader("Content-Type", "application/sarif+json");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safeName}.sarif.json"`
    );
    res.json(reportToSarif(report));
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/reports/:id
 * Deletes a single report from disk.
 */
async function deleteReportById(req, res, next) {
  try {
    const deleted = await deleteReportFromStore(req.params.id);

    if (!deleted) {
      return res.status(404).json({ message: "Report not found." });
    }

    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

module.exports = { listReports, getReportById, getReportSarif, deleteReportById };
