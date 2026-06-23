const { severityWeights } = require("./rules");

function summarizeCategories(findings) {
  const categories = new Map();

  for (const finding of findings) {
    const current = categories.get(finding.category) || {
      category: finding.category,
      total: 0,
      critical: 0,
      high: 0,
      medium: 0,
      low: 0
    };

    current.total += 1;
    current[finding.severity] += 1;
    categories.set(finding.category, current);
  }

  return [...categories.values()].sort((a, b) => {
    const aRisk = a.critical * 4 + a.high * 3 + a.medium * 2 + a.low;
    const bRisk = b.critical * 4 + b.high * 3 + b.medium * 2 + b.low;
    return bRisk - aRisk;
  });
}

function buildRemediationPlan(findings) {
  const groupedFixes = new Map();

  for (const finding of findings) {
    const key = finding.ruleId;
    const current = groupedFixes.get(key) || {
      title: finding.title,
      severity: finding.severity,
      category: finding.category,
      fix: finding.fix,
      affectedFiles: new Set(),
      count: 0
    };

    current.count += 1;
    current.affectedFiles.add(finding.file);
    groupedFixes.set(key, current);
  }

  return [...groupedFixes.values()]
    .sort((a, b) => severityWeights[b.severity] - severityWeights[a.severity] || b.count - a.count)
    .slice(0, 6)
    .map((item, index) => ({
      step: index + 1,
      title: item.title,
      severity: item.severity,
      category: item.category,
      fix: item.fix,
      count: item.count,
      affectedFiles: [...item.affectedFiles].slice(0, 5)
    }));
}

function buildExecutiveSummary({ score, findings, severityCounts }) {
  if (findings.length === 0) {
    return "No matching issues were found by the current scanner rules. Keep dependency updates, secret handling, and auth tests in your launch checklist.";
  }

  if (severityCounts.critical > 0) {
    return `Do not launch yet. Fix ${severityCounts.critical} critical issue${severityCounts.critical === 1 ? "" : "s"} first, then retest authentication, secrets, and database access.`;
  }

  if (severityCounts.high > 0) {
    return `High-risk issues remain. Fix ${severityCounts.high} high severity issue${severityCounts.high === 1 ? "" : "s"} before sharing this app with real users.`;
  }

  if (score < 85) {
    return "The app is close, but medium-risk launch hygiene issues still need attention.";
  }

  return "The app looks launchable against the current MVP checks. Run deeper dependency and runtime scans before production.";
}

function buildReport({ score, findings, severityCounts }) {
  return {
    executiveSummary: buildExecutiveSummary({ score, findings, severityCounts }),
    categorySummary: summarizeCategories(findings),
    remediationPlan: buildRemediationPlan(findings)
  };
}

module.exports = { buildReport };
