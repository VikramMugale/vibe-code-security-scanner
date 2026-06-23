"use strict";

const fs = require("node:fs/promises");
const { scanProject } = require("../scanner/scanProject");
const { cloneGithubRepo } = require("../scanner/github");
const { saveReport } = require("../reports/reportStore");

/**
 * POST /api/scan
 * Body is already validated and coerced by validateBody middleware.
 */
async function createScan(req, res, next) {
  const { mode, projectPath, githubUrl } = req.body;

  try {
    if (mode === "github") {
      if (!githubUrl) {
        return res
          .status(400)
          .json({ message: "Enter a public GitHub repository URL." });
      }

      const cloned = await cloneGithubRepo(githubUrl);

      try {
        const result = await scanProject(cloned.projectPath);
        const report = await saveReport({
          ...result,
          source: {
            type: "github",
            label: cloned.repo,
            originalInput: githubUrl,
          },
        });
        return res.json(report);
      } finally {
        // Always clean up the temp clone, even if scan throws
        await fs.rm(cloned.tempRoot, { recursive: true, force: true });
      }
    }

    // Local scan
    if (!projectPath) {
      return res
        .status(400)
        .json({ message: "Enter a local project folder path." });
    }

    const result = await scanProject(projectPath);
    const report = await saveReport({
      ...result,
      source: {
        type: "local",
        label: result.projectPath,
        originalInput: projectPath,
      },
    });

    return res.json(report);
  } catch (error) {
    // Pass errors with an explicit .status to the error handler so they are
    // returned as-is; others become 500s.
    next(error);
  }
}

module.exports = { createScan };
