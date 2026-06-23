const severityToLevel = {
  critical: "error",
  high: "error",
  medium: "warning",
  low: "note"
};

function uniqueRules(findings) {
  const rules = new Map();

  for (const finding of findings) {
    if (!rules.has(finding.ruleId)) {
      rules.set(finding.ruleId, {
        id: finding.ruleId,
        name: finding.title,
        shortDescription: { text: finding.title },
        fullDescription: { text: finding.why },
        help: { text: finding.fix },
        properties: {
          category: finding.category,
          severity: finding.severity
        }
      });
    }
  }

  return [...rules.values()];
}

function reportToSarif(report) {
  return {
    version: "2.1.0",
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    runs: [
      {
        tool: {
          driver: {
            name: "Vibe-Code Security Scanner",
            informationUri: "https://example.local/vibe-code-security-scanner",
            rules: uniqueRules(report.findings || [])
          }
        },
        results: (report.findings || []).map((finding) => ({
          ruleId: finding.ruleId,
          level: severityToLevel[finding.severity] || "warning",
          message: {
            text: `${finding.title}: ${finding.fix}`
          },
          locations: [
            {
              physicalLocation: {
                artifactLocation: {
                  uri: finding.file === "project-wide" ? "project-wide" : finding.file.replace(/\\/g, "/")
                },
                region: {
                  startLine: Math.max(1, finding.line || 1)
                }
              }
            }
          ],
          properties: {
            category: finding.category,
            severity: finding.severity,
            evidence: finding.evidence
          }
        }))
      }
    ]
  };
}

module.exports = { reportToSarif };
