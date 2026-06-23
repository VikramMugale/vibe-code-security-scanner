const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const https = require("node:https");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const AdmZip = require("adm-zip");

const execFileAsync = promisify(execFile);

function parseGithubUrl(input) {
  let url;

  try {
    url = new URL(input);
  } catch (_error) {
    return null;
  }

  if (url.hostname !== "github.com") {
    return null;
  }

  const [owner, repo] = url.pathname.replace(/^\/|\/$/g, "").split("/");

  if (!owner || !repo || owner.includes("..") || repo.includes("..")) {
    return null;
  }

  return {
    owner,
    repo: repo.replace(/\.git$/i, ""),
    cloneUrl: `https://github.com/${owner}/${repo.replace(/\.git$/i, "")}.git`
  };
}

/**
 * Fetch a URL and return it as a Buffer, handling redirects (up to redirectsRemaining times).
 */
function fetchUrlBuffer(urlStr, token, redirectsRemaining = 5) {
  return new Promise((resolve, reject) => {
    if (redirectsRemaining <= 0) {
      return reject(new Error("Too many redirects"));
    }

    const url = new URL(urlStr);
    const headers = {
      "User-Agent": "vibe-code-security-scanner/1.0",
      "Accept": "application/vnd.github+json"
    };

    if (token) {
      headers["Authorization"] = `token ${token}`;
    }

    https.get(url, { headers }, (res) => {
      // Follow redirect
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return resolve(fetchUrlBuffer(res.headers.location, token, redirectsRemaining - 1));
      }

      if (res.statusCode !== 200) {
        return reject(new Error(`Failed to fetch ${urlStr}: Status ${res.statusCode}`));
      }

      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => resolve(Buffer.concat(chunks)));
      res.on("error", (err) => reject(err));
    }).on("error", (err) => reject(err));
  });
}

async function cloneGithubRepo(githubUrl) {
  const parsed = parseGithubUrl(githubUrl);

  if (!parsed) {
    const error = new Error("Enter a valid public GitHub repository URL.");
    error.status = 400;
    throw error;
  }

  const token = process.env.GITHUB_TOKEN;
  // Inject token in clone URL if present
  const cloneUrl = token
    ? `https://${token}@github.com/${parsed.owner}/${parsed.repo}.git`
    : parsed.cloneUrl;

  const parentDir = await fs.mkdtemp(path.join(os.tmpdir(), "vibe-scan-"));
  const targetDir = path.join(parentDir, `${parsed.owner}-${parsed.repo}`);

  let useZip = process.env.CLONE_MODE === "zip";

  if (!useZip) {
    try {
      await execFileAsync("git", ["clone", "--depth", "1", cloneUrl, targetDir], {
        timeout: 60000,
        maxBuffer: 1024 * 1024
      });
    } catch (error) {
      if (error.code === "ENOENT" || error.syscall === "spawn") {
        console.log("[github] Git CLI not found on server. Falling back to Zip-based download.");
        useZip = true;
      } else {
        console.error("[github] Git clone failed:", error.message);
        console.log("[github] Attempting fallback to Zip-based download.");
        useZip = true;
      }
    }
  }

  if (useZip) {
    try {
      // Request default branch zipball directly
      const zipUrl = `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/zipball`;
      const buffer = await fetchUrlBuffer(zipUrl, token);
      const zip = new AdmZip(buffer);
      await fs.mkdir(targetDir, { recursive: true });
      zip.extractAllTo(targetDir, true);
    } catch (zipError) {
      await fs.rm(parentDir, { recursive: true, force: true });
      console.error("[github] Zip download failed:", zipError.message);
      const finalError = new Error("Could not fetch repository. Verify the URL is correct, the repository is public, or configure GITHUB_TOKEN.");
      finalError.status = 400;
      throw finalError;
    }
  }

  // Handle GitHub zipball nested folder extraction (GitHub zips are packed inside a single directory like owner-repo-hash)
  let projectPath = targetDir;
  try {
    const entries = await fs.readdir(targetDir);
    if (entries.length === 1) {
      const nestedDir = path.join(targetDir, entries[0]);
      const stat = await fs.stat(nestedDir);
      if (stat.isDirectory()) {
        projectPath = nestedDir;
      }
    }
  } catch (err) {
    console.error("[github] Nested directory check failed:", err.message);
  }

  return {
    repo: `${parsed.owner}/${parsed.repo}`,
    tempRoot: parentDir,
    projectPath
  };
}

module.exports = { cloneGithubRepo, parseGithubUrl };
