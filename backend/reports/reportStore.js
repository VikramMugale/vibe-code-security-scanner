const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const path = require("node:path");
const { getDb } = require("../config/db");

const reportsDir = path.resolve(__dirname, "../data/reports");

async function ensureReportsDir() {
  await fs.mkdir(reportsDir, { recursive: true });
}

function publicReportSummary(report) {
  return {
    id: report.id,
    scannedAt: report.scannedAt,
    score: report.score,
    launchReadiness: report.launchReadiness,
    severityCounts: report.severityCounts,
    source: report.source,
    scannedFiles: report.scannedFiles,
    findingCount: report.findings?.length || 0
  };
}

async function saveReport(report) {
  const id = crypto.randomUUID();
  const storedReport = {
    ...report,
    id
  };

  const db = getDb();
  if (db) {
    await db.collection("reports").insertOne(storedReport);
    return storedReport;
  }

  await ensureReportsDir();
  await fs.writeFile(path.join(reportsDir, `${id}.json`), JSON.stringify(storedReport, null, 2), "utf8");
  return storedReport;
}

async function listReports() {
  const db = getDb();
  if (db) {
    const rawReports = await db
      .collection("reports")
      .find()
      .sort({ scannedAt: -1 })
      .limit(20)
      .toArray();
    return rawReports.map(publicReportSummary);
  }

  await ensureReportsDir();
  const files = await fs.readdir(reportsDir);
  const reports = [];

  for (const file of files.filter((name) => name.endsWith(".json"))) {
    const text = await fs.readFile(path.join(reportsDir, file), "utf8").catch(() => null);

    if (!text) {
      continue;
    }

    try {
      reports.push(publicReportSummary(JSON.parse(text)));
    } catch (_error) {
      continue;
    }
  }

  return reports.sort((a, b) => new Date(b.scannedAt) - new Date(a.scannedAt)).slice(0, 20);
}

async function getReport(id) {
  if (!/^[a-f0-9-]{36}$/i.test(id)) {
    return null;
  }

  const db = getDb();
  if (db) {
    const report = await db.collection("reports").findOne({ id });
    if (report) {
      delete report._id; // strip internal MongoDB id
    }
    return report;
  }

  const text = await fs.readFile(path.join(reportsDir, `${id}.json`), "utf8").catch(() => null);
  return text ? JSON.parse(text) : null;
}

async function deleteReport(id) {
  if (!/^[a-f0-9-]{36}$/i.test(id)) {
    return false;
  }

  const db = getDb();
  if (db) {
    const res = await db.collection("reports").deleteOne({ id });
    return res.deletedCount > 0;
  }

  const filePath = path.join(reportsDir, `${id}.json`);
  try {
    await fs.unlink(filePath);
    return true;
  } catch (_error) {
    return false;
  }
}

module.exports = { getReport, listReports, saveReport, deleteReport };
