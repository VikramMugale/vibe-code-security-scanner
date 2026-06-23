"use strict";

const https = require("node:https");
const path = require("node:path");
const semver = require("semver");

// ── In-memory OSV cache (keyed by "name@version") ───────────────────────────
const osvCache = new Map();

// ── Packages with known risky version ranges (quick local check) ─────────────
const riskyDependencyVersions = [
  {
    name: "multer",
    range: "<2.0.0",
    severity: "high",
    title: "Multer 1.x detected",
    why: "Older upload middleware is a common weak spot in AI-built apps because upload validation is often skipped.",
    fix: "Upgrade to the current major version where possible and enforce file size, MIME type, and extension validation."
  },
  {
    name: "jsonwebtoken",
    range: "<9.0.0",
    severity: "high",
    title: "Old jsonwebtoken version detected",
    why: "Authentication libraries should be kept current because token parsing and signature validation bugs have high impact.",
    fix: "Upgrade jsonwebtoken and add tests for token expiry, issuer, audience, and missing secret handling."
  },
  {
    name: "express",
    range: "<4.18.0",
    severity: "medium",
    title: "Old Express version detected",
    why: "Old framework versions can carry security and compatibility risk across every route.",
    fix: "Upgrade Express and rerun the app's route and middleware tests."
  },
  {
    name: "mongoose",
    range: "<7.0.0",
    severity: "medium",
    title: "Old Mongoose version detected",
    why: "Database libraries are sensitive dependencies because they touch validation, query construction, and connection handling.",
    fix: "Upgrade Mongoose and validate request payloads before building queries."
  },
  {
    name: "axios",
    range: "<1.6.0",
    severity: "medium",
    title: "Old Axios version detected",
    why: "HTTP clients sit on network boundaries and should be patched regularly.",
    fix: "Upgrade Axios and avoid passing untrusted URLs directly into server-side requests."
  },
  {
    name: "lodash",
    range: "<4.17.21",
    severity: "high",
    title: "Vulnerable Lodash version detected",
    why: "Older Lodash versions contain prototype pollution vulnerabilities that can affect the entire Node.js process.",
    fix: "Upgrade to lodash >= 4.17.21 immediately."
  },
  {
    name: "minimist",
    range: "<1.2.6",
    severity: "medium",
    title: "Vulnerable minimist version detected",
    why: "Versions below 1.2.6 are vulnerable to prototype pollution.",
    fix: "Upgrade minimist to >= 1.2.6."
  }
];

// ── OSV API helper ───────────────────────────────────────────────────────────

function httpsPost(url, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const urlObj = new URL(url);

    const options = {
      hostname: urlObj.hostname,
      path: urlObj.pathname,
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(data),
        "User-Agent": "vibe-code-security-scanner/1.0"
      },
      timeout: 8000
    };

    const req = https.request(options, (res) => {
      let raw = "";
      res.on("data", (chunk) => { raw += chunk; });
      res.on("end", () => {
        try {
          resolve(JSON.parse(raw));
        } catch {
          resolve(null);
        }
      });
    });

    req.on("error", reject);
    req.on("timeout", () => { req.destroy(); reject(new Error("OSV timeout")); });
    req.write(data);
    req.end();
  });
}

/**
 * Query OSV.dev batch API for a list of {name, version} packages.
 * Returns a map: "name@version" → array of OSV vulnerability objects.
 */
async function queryOsvBatch(packages) {
  const uncached = packages.filter((p) => !osvCache.has(`${p.name}@${p.version}`));

  if (uncached.length > 0) {
    try {
      const body = {
        queries: uncached.map((p) => ({
          version: { name: p.name, version: p.version },
          package: { name: p.name, ecosystem: "npm" }
        }))
      };

      const response = await httpsPost("https://api.osv.dev/v1/querybatch", body);

      if (response && Array.isArray(response.results)) {
        response.results.forEach((result, i) => {
          const key = `${uncached[i].name}@${uncached[i].version}`;
          osvCache.set(key, result.vulns || []);
        });
      }
    } catch {
      // OSV unavailable — silently skip, don't fail the scan
    }
  }

  const resultMap = new Map();
  packages.forEach((p) => {
    const key = `${p.name}@${p.version}`;
    resultMap.set(key, osvCache.get(key) || []);
  });

  return resultMap;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function cleanVersion(version) {
  const min = semver.minVersion(version);
  return min ? min.version : null;
}

function dependencyFinding({ ruleId, title, severity, file, packageName, version, why, fix }) {
  return {
    id: `${ruleId}:${file}:${packageName}`,
    ruleId,
    title,
    severity,
    category: "Dependencies",
    file,
    line: 1,
    evidence: `${packageName}@${version}`,
    why,
    fix
  };
}

// ── Main ─────────────────────────────────────────────────────────────────────

async function findDependencyIssues(textByFile) {
  const findings = [];
  const allPackages = [];   // collect for OSV batch query

  // Parse each package.json found in the project
  const packageFiles = Object.entries(textByFile)
    .filter(([file]) => /(^|[/\\])package\.json$/i.test(file));

  const parsedManifests = [];

  for (const [file, text] of packageFiles) {
    let manifest;
    try { manifest = JSON.parse(text); } catch { continue; }

    const deps = {
      ...manifest.dependencies,
      ...manifest.devDependencies,
      ...manifest.optionalDependencies
    };

    for (const [name, rawVersion] of Object.entries(deps)) {
      const version = cleanVersion(rawVersion);
      if (!version) continue;

      parsedManifests.push({ file, name, version, rawVersion });
      allPackages.push({ name, version });
    }
  }

  // ── 1. Local version-range checks (instant, no network) ──────────────────
  for (const { file, name, version, rawVersion } of parsedManifests) {
    for (const rule of riskyDependencyVersions) {
      if (name === rule.name && semver.satisfies(version, rule.range, { includePrerelease: true })) {
        findings.push(dependencyFinding({
          ruleId: "dependency-version-risk",
          title: rule.title,
          severity: rule.severity,
          file: path.normalize(file),
          packageName: name,
          version: rawVersion,
          why: rule.why,
          fix: rule.fix
        }));
      }
    }
  }

  // ── 2. OSV real CVE check (async, network) ────────────────────────────────
  if (allPackages.length > 0) {
    // Dedupe by name@version before querying
    const unique = [...new Map(allPackages.map((p) => [`${p.name}@${p.version}`, p])).values()];

    const osvResults = await queryOsvBatch(unique);

    for (const { file, name, version, rawVersion } of parsedManifests) {
      const key = `${name}@${version}`;
      const vulns = osvResults.get(key) || [];

      for (const vuln of vulns) {
        const aliases = vuln.aliases || [];
        const cveId = aliases.find((a) => a.startsWith("CVE-")) || vuln.id;
        const summary = vuln.summary || "Known vulnerability";
        const severity = inferOsvSeverity(vuln);

        findings.push(dependencyFinding({
          ruleId: "osv-cve",
          title: `${cveId}: ${name}@${version}`,
          severity,
          file: path.normalize(file),
          packageName: name,
          version: rawVersion,
          why: `${summary} (Source: OSV.dev — ${vuln.id})`,
          fix: `Upgrade ${name} to a patched version. Check https://osv.dev/vulnerability/${vuln.id} for details and fix versions.`
        }));
      }
    }
  }

  // Dedupe: if the same package already has a version-risk finding AND a CVE, keep both
  return dedupeFindings(findings);
}

function inferOsvSeverity(vuln) {
  // Use CVSS score if present
  const severity = vuln.database_specific?.severity;
  if (severity) {
    const s = severity.toLowerCase();
    if (s === "critical") return "critical";
    if (s === "high") return "high";
    if (s === "medium") return "medium";
    return "low";
  }
  // Fallback: use CVSS v3 score
  const cvss = vuln.severity?.find((s) => s.type === "CVSS_V3");
  if (cvss) {
    const score = parseFloat(cvss.score);
    if (score >= 9.0) return "critical";
    if (score >= 7.0) return "high";
    if (score >= 4.0) return "medium";
    return "low";
  }
  return "high"; // unknown severity → treat as high
}

function dedupeFindings(findings) {
  const seen = new Set();
  return findings.filter((f) => {
    const key = `${f.ruleId}:${f.file}:${f.evidence}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

module.exports = { findDependencyIssues };
