const fs = require("node:fs/promises");
const path = require("node:path");
const fg = require("fast-glob");
const { ruleCatalog, severityWeights } = require("./rules");
const { findDependencyIssues } = require("./dependencyChecks");
const { buildReport } = require("./reportBuilder");

const MAX_FILE_SIZE_BYTES = 250 * 1024;
const SCANNABLE_EXTENSIONS = new Set([
  ".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs",
  ".py", ".java", ".php", ".rb", ".go",
  ".json", ".env", ".yml", ".yaml"
]);

const ignoredDirectories = [
  "**/node_modules/**",
  "**/.git/**",
  "**/dist/**",
  "**/build/**",
  "**/.next/**",
  "**/coverage/**",
  "**/.angular/**",
  "**/data/**",
  "**/samples/**"
];

function normalizeSeverityCounts(findings) {
  return findings.reduce((counts, finding) => {
    counts[finding.severity] = (counts[finding.severity] || 0) + 1;
    return counts;
  }, { critical: 0, high: 0, medium: 0, low: 0 });
}

function calculateScore(findings) {
  const penalty = findings.reduce((total, finding) => total + severityWeights[finding.severity], 0);
  return Math.max(0, 100 - penalty);
}

function getLineNumber(text, index) {
  return text.slice(0, index).split(/\r?\n/).length;
}

function createFinding(rule, file, line, evidence) {
  return {
    id: `${rule.id}:${file}:${line}`,
    ruleId: rule.id,
    title: rule.title,
    severity: rule.severity,
    category: rule.category,
    file,
    line,
    evidence: evidence.trim().slice(0, 160),
    why: rule.why,
    fix: rule.fix
  };
}

function dedupeFindings(findings) {
  const seen = new Set();

  return findings.filter((finding) => {
    const key = `${finding.ruleId}:${finding.file}:${finding.line}`;

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

async function loadFiles(projectPath) {
  const files = await fg(["**/*"], {
    cwd: projectPath,
    dot: true,
    onlyFiles: true,
    ignore: ignoredDirectories,
    absolute: false
  });

  const textByFile = {};
  const scannedFiles = [];

  for (const file of files) {
    const extension = path.extname(file).toLowerCase();
    const baseName = path.basename(file).toLowerCase();
    const isEnvLike = baseName.startsWith(".env");

    if (!SCANNABLE_EXTENSIONS.has(extension) && !isEnvLike) {
      continue;
    }

    const fullPath = path.join(projectPath, file);
    const stat = await fs.stat(fullPath);

    if (stat.size > MAX_FILE_SIZE_BYTES) {
      continue;
    }

    const text = await fs.readFile(fullPath, "utf8").catch(() => "");
    textByFile[file] = text;
    scannedFiles.push(file);
  }

  return { files: scannedFiles, textByFile };
}

async function scanProject(projectPath) {
  const resolvedPath = path.resolve(projectPath);
  const stat = await fs.stat(resolvedPath).catch(() => null);

  if (!stat || !stat.isDirectory()) {
    const error = new Error("Project path must be an existing folder.");
    error.status = 400;
    throw error;
  }

  const { files, textByFile } = await loadFiles(resolvedPath);
  const findings = [];

  for (const file of files) {
    for (const rule of ruleCatalog) {
      if (rule.fileNameCheck && rule.fileNameCheck(file)) {
        findings.push(createFinding(rule, file, 1, file));
      }
    }
  }

  for (const [file, text] of Object.entries(textByFile)) {
    for (const rule of ruleCatalog) {
      if (!rule.patterns) {
        continue;
      }

      for (const pattern of rule.patterns) {
        const regex = new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`);
        let match;

        while ((match = regex.exec(text)) !== null) {
          findings.push(createFinding(rule, file, getLineNumber(text, match.index), match[0]));
        }
      }
    }
  }

  for (const rule of ruleCatalog) {
    if (rule.projectCheck) {
      const projectEvidence = rule.projectCheck({ files, textByFile });

      if (projectEvidence) {
        findings.push(createFinding(rule, "project-wide", 1, String(projectEvidence)));
      }
    }
  }

  findings.push(...await findDependencyIssues(textByFile));

  const uniqueFindings = dedupeFindings(findings);
  const severityCounts = normalizeSeverityCounts(uniqueFindings);
  const score = calculateScore(uniqueFindings);
  const sortedFindings = uniqueFindings.sort((a, b) => severityWeights[b.severity] - severityWeights[a.severity]);
  const report = buildReport({ score, findings: sortedFindings, severityCounts });

  return {
    projectPath: resolvedPath,
    scannedAt: new Date().toISOString(),
    scannedFiles: files.length,
    score,
    launchReadiness: score >= 85 ? "Ready with minor fixes" : score >= 65 ? "Needs fixes before launch" : "Do not launch yet",
    severityCounts,
    ...report,
    findings: sortedFindings
  };
}

module.exports = { scanProject };
