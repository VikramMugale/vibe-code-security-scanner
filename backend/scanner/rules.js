"use strict";

const ruleCatalog = [
  {
    id: "secret-hardcoded",
    title: "Possible hardcoded secret",
    severity: "critical",
    category: "Secrets",
    patterns: [
      /(?:api[_-]?key|secret|token|password|private[_-]?key)\s*[:=]\s*["'][^"'\n]{12,}["']/i,
      /AIza[0-9A-Za-z\-_]{20,}/,
      /sk-[A-Za-z0-9]{20,}/,
      /mongodb(?:\+srv)?:\/\/[^"'\s@]+:[^"'\s@]+@/i
    ],
    why: "Secrets committed in source code can be copied by anyone with repo access and abused in production.",
    fix: "Move secrets into environment variables, rotate exposed keys, and keep .env files out of Git."
  },
  {
    id: "jwt-weak-secret",
    title: "Weak or fallback JWT secret",
    severity: "high",
    category: "Authentication",
    patterns: [
      /jwt\.sign\([^)]*["'](?:secret|password|123456|changeme|dev-secret)["']/is,
      /process\.env\.[A-Z0-9_]*JWT[A-Z0-9_]*\s*\|\|\s*["'][^"']{1,16}["']/i
    ],
    why: "Weak JWT secrets let attackers forge login tokens and impersonate users.",
    fix: "Require a long random JWT secret from the environment and fail startup if it is missing."
  },
  {
    id: "cors-open",
    title: "CORS allows every origin",
    severity: "medium",
    category: "API Security",
    patterns: [
      /cors\s*\(\s*\)/i,
      /origin\s*:\s*["']\*["']/i
    ],
    why: "Open CORS makes it easier for malicious websites to interact with your API from a user's browser.",
    fix: "Restrict CORS to your frontend domains and separate development origins from production origins."
  },
  {
    id: "missing-rate-limit",
    title: "Express app has no obvious rate limiting",
    severity: "medium",
    category: "Abuse Protection",
    projectCheck: ({ files, textByFile }) => {
      const hasExpress = Object.values(textByFile).some((text) =>
        /require\(["']express["']\)|from ["']express["']/.test(text)
      );
      const hasLimiter =
        files.some((file) => /rate-?limit/i.test(file)) ||
        Object.values(textByFile).some((text) =>
          /express-rate-limit|rateLimit\s*\(/i.test(text)
        );
      return hasExpress && !hasLimiter
        ? "Express detected, but no express-rate-limit usage found"
        : false;
    },
    why: "Login, signup, AI, and upload endpoints can be spammed without request limits.",
    fix: "Add express-rate-limit to sensitive routes and stricter limits for auth, uploads, and AI calls."
  },
  {
    id: "unsafe-file-upload",
    title: "File upload lacks visible validation",
    severity: "high",
    category: "Input Handling",
    patterns: [
      /multer\s*\(\s*\{\s*\}\s*\)/is,
      /upload\.single\(["'][^"']+["']\)/i
    ],
    why: "Unvalidated uploads can allow oversized files, unexpected file types, or dangerous content.",
    fix: "Validate MIME type, extension, file size, storage path, and scan or transform uploaded files before use."
  },
  {
    id: "sql-template-interpolation",
    title: "Possible SQL injection through string interpolation",
    severity: "critical",
    category: "Database",
    patterns: [
      /query\s*\(\s*`[^`]*(SELECT|INSERT|UPDATE|DELETE)[^`]*\$\{/is,
      /execute\s*\(\s*`[^`]*(SELECT|INSERT|UPDATE|DELETE)[^`]*\$\{/is
    ],
    why: "Building SQL with user-controlled strings can let attackers read, modify, or delete database data.",
    fix: "Use parameterized queries with placeholders instead of string interpolation."
  },
  {
    id: "mongo-nosql-injection",
    title: "Possible NoSQL injection pattern",
    severity: "high",
    category: "Database",
    patterns: [
      /findOne\s*\(\s*req\.(body|query|params)/i,
      /find\s*\(\s*req\.(body|query|params)/i
    ],
    why: "Passing request objects directly into Mongo queries can allow operator injection such as $ne or $gt.",
    fix: "Pick explicit fields from the request, validate them with a schema, and reject unexpected operators."
  },
  {
    id: "debug-error-leak",
    title: "Error details may leak to clients",
    severity: "medium",
    category: "Information Exposure",
    patterns: [
      /res\.status\([45]\d\d\)\.json\(\s*\{[^}]*error\s*:\s*error\.message/is,
      /res\.send\(\s*err(?:or)?\.stack\s*\)/i
    ],
    why: "Raw errors can expose stack traces, file paths, SQL details, or internal service names.",
    fix: "Log detailed errors server-side and return safe, generic messages to users."
  },
  {
    id: "env-file-committed",
    title: ".env-style file is present in the scanned project",
    severity: "high",
    category: "Secrets",
    fileNameCheck: (file) => /(^|[/\\])\.env(?!\.example|\.sample)(\.|$)/i.test(file),
    why: ".env files commonly contain API keys, database URLs, and signing secrets.",
    fix: "Remove .env files from Git, rotate exposed values, and commit only .env.example."
  },
  {
    id: "lockfile-missing",
    title: "Dependency lockfile is missing",
    severity: "medium",
    category: "Dependencies",
    projectCheck: ({ files }) => {
      const hasPackageJson = files.some((file) =>
        /(^|[/\\])package\.json$/i.test(file)
      );
      const hasLockfile = files.some((file) =>
        /(^|[/\\])(package-lock\.json|pnpm-lock\.yaml|yarn\.lock)$/i.test(file)
      );
      return hasPackageJson && !hasLockfile
        ? "package.json found, but no package-lock.json, pnpm-lock.yaml, or yarn.lock found"
        : false;
    },
    why: "Without a lockfile, installs can drift over time and production may run different dependency versions than development.",
    fix: "Commit package-lock.json, pnpm-lock.yaml, or yarn.lock and use reproducible installs in deployment."
  },
  {
    id: "package-scripts-risk",
    title: "Package scripts may run risky install-time commands",
    severity: "high",
    category: "Supply Chain",
    patterns: [
      /"(preinstall|postinstall|prepare)"\s*:\s*"[^"]*(curl|wget|powershell|Invoke-WebRequest|chmod|bash|sh\s+-c)[^"]*"/i
    ],
    why: "Install-time scripts can execute commands on developer and CI machines before the app even starts.",
    fix: "Remove unnecessary install scripts, pin trusted packages, and review package scripts before deployment."
  },
  {
    id: "frontend-secret-exposure",
    title: "Frontend env variable may expose a backend secret",
    severity: "critical",
    category: "Secrets",
    patterns: [
      /(?:NEXT_PUBLIC_|VITE_|REACT_APP_)(?:[A-Z0-9_]*(?:SECRET|KEY|TOKEN|PASSWORD|AUTH)[A-Z0-9_]*)\s*=\s*[^\s#\n]{8,}/i
    ],
    why: "Variables prefixed with NEXT_PUBLIC_, VITE_, or REACT_APP_ are bundled into client-side JavaScript and visible to every browser user — they should never hold backend secrets.",
    fix: "Never put secrets in public env vars. Move backend-only secrets to server-side environment variables that are never sent to the browser."
  },
  {
    id: "missing-auth-middleware",
    title: "Express route defined without visible auth middleware",
    severity: "high",
    category: "Authentication",
    patterns: [
      /router\.(get|post|put|patch|delete)\s*\(\s*["'][^"']{2,}["']\s*,\s*async\s*(?:function\s*)?\(/i,
      /app\.(get|post|put|patch|delete)\s*\(\s*["'][^"']{2,}["']\s*,\s*async\s*(?:function\s*)?\(/i
    ],
    why: "Routes that jump straight to an async handler with no middleware between them commonly skip authentication. Any user (or bot) can call these endpoints.",
    fix: "Insert an auth middleware (verifyToken, requireAuth, passport.authenticate, etc.) as the second argument before your async handler on all non-public routes."
  },
  {
    id: "dangerous-eval",
    title: "Dangerous dynamic code execution detected",
    severity: "critical",
    category: "Code Injection",
    patterns: [
      /\beval\s*\(/,
      /new\s+Function\s*\(/,
      /setTimeout\s*\(\s*["'`][^"'`]{1,}/,
      /setInterval\s*\(\s*["'`][^"'`]{1,}/,
      /vm\.runIn(?:New|This)Context\s*\(/
    ],
    why: "The eval function and the Function constructor execute arbitrary JavaScript. If any user-controlled input reaches them, an attacker can run any code on your server (RCE).",
    fix: "Replace eval usage with JSON.parse() for data, or an explicit lookup table for dispatch. Never pass user input to eval, setTimeout (using string), or new Function."
  },

  // ── NEW RULES ─────────────────────────────────────────────────────────────

  {
    id: "missing-security-headers",
    title: "Helmet.js (security headers) not detected",
    severity: "medium",
    category: "Security Headers",
    projectCheck: ({ files, textByFile }) => {
      const hasExpress = Object.values(textByFile).some((text) =>
        /require\(["']express["']\)|from ["']express["']/.test(text)
      );
      const hasHelmet = Object.values(textByFile).some((text) =>
        /require\(["']helmet["']\)|from ["']helmet["']|helmet\s*\(/i.test(text)
      );
      return hasExpress && !hasHelmet
        ? "Express app found but no helmet() middleware detected"
        : false;
    },
    why: "Without security headers (CSP, X-Frame-Options, HSTS, etc.) browsers have no protection against clickjacking, MIME sniffing, and cross-site scripting.",
    fix: "Run: npm install helmet  •  Then add: app.use(helmet()) near the top of your Express middleware chain."
  },
  {
    id: "insecure-cookie",
    title: "Cookie set without security flags",
    severity: "high",
    category: "Authentication",
    patterns: [
      /res\.cookie\s*\((?:(?!httpOnly)[^)]){8,}\)/is,
      /res\.cookie\s*\((?:(?!secure)[^)]){8,}\)/is,
      /cookie\s*:\s*\{(?:(?!httpOnly)[^}])*\}/is
    ],
    why: "Cookies without HttpOnly can be read by JavaScript (XSS theft). Without Secure they are sent over plain HTTP. Without SameSite they are vulnerable to CSRF.",
    fix: "Always set: res.cookie('name', value, { httpOnly: true, secure: true, sameSite: 'strict' })"
  },
  {
    id: "xss-dangerous-html",
    title: "Dangerous HTML injection pattern detected",
    severity: "critical",
    category: "XSS",
    patterns: [
      /dangerouslySetInnerHTML\s*=\s*\{\s*\{/i,
      /innerHTML\s*=\s*(?!["'`]\s*["'`])/i,
      /document\.write\s*\(/i,
      /\.insertAdjacentHTML\s*\(/i
    ],
    why: "Injecting raw HTML allows Cross-Site Scripting (XSS). If any user-controlled data flows into these APIs, an attacker can execute arbitrary JavaScript in victims' browsers.",
    fix: "Use textContent instead of innerHTML. For React, avoid dangerouslySetInnerHTML entirely. If you must render HTML, sanitize with DOMPurify first."
  },
  {
    id: "hardcoded-admin-credentials",
    title: "Hardcoded admin or default credentials",
    severity: "critical",
    category: "Secrets",
    patterns: [
      /(?:username|user|login)\s*[:=]\s*["']admin["']/i,
      /(?:password|pass|pwd)\s*[:=]\s*["'](?:admin|password|1234|root|test|demo)["']/i,
      /admin\s*:\s*admin/i,
      /root\s*:\s*root/i
    ],
    why: "Hardcoded admin credentials are the first thing attackers try. If found in any environment file or config, the account is immediately compromised.",
    fix: "Remove all default credentials. Enforce strong passwords, use environment variables for admin secrets, and implement account lockout after failed attempts."
  },
  {
    id: "open-redirect",
    title: "Possible open redirect via user-controlled URL",
    severity: "high",
    category: "Input Handling",
    patterns: [
      /res\.redirect\s*\(\s*req\.(query|body|params)\s*[\[.]/i,
      /res\.redirect\s*\(\s*(?:req\.query|req\.body|req\.params)\b/i,
      /location\.href\s*=\s*(?:location\.search|new URLSearchParams|req\.query)/i
    ],
    why: "Redirecting to a URL from user input lets attackers craft phishing links that appear to come from your trusted domain (e.g. yourapp.com/go?url=evil.com).",
    fix: "Validate redirect targets against an allowlist of trusted domains. Never redirect to arbitrary URLs from query params or request bodies."
  }
];

const severityWeights = {
  critical: 25,
  high: 15,
  medium: 8,
  low: 3
};

module.exports = { ruleCatalog, severityWeights };
