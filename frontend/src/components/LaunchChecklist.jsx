import { useState, useEffect } from 'react'
import {
  ShieldCheck, KeyRound, Database, Globe, Package,
  CheckSquare, Square, RotateCcw, Trophy
} from 'lucide-react'

const STORAGE_KEY = 'vibe-scanner-checklist'

const CATEGORIES = [
  {
    id: 'secrets',
    icon: KeyRound,
    label: 'Secrets & Environment',
    color: '#ef4444',
    items: [
      {
        id: 'no-env-git',
        text: 'Add .env to .gitignore — never commit real credentials',
        detail: 'Run: echo ".env" >> .gitignore  •  Then: git rm --cached .env (if already tracked)',
      },
      {
        id: 'env-example',
        text: 'Commit a .env.example with placeholder values only',
        detail: 'Document every env var your app needs, with fake values like SECRET_KEY=your-secret-here',
      },
      {
        id: 'no-public-secrets',
        text: 'No secrets in VITE_ / NEXT_PUBLIC_ / REACT_APP_ variables',
        detail: 'These are bundled into the browser JS bundle. Every user can read them. Backend-only secrets stay server-side.',
      },
      {
        id: 'rotate-keys',
        text: 'Rotate any keys that were ever committed to Git',
        detail: 'Even for 1 second, a committed secret is compromised. Rotate immediately via the provider dashboard.',
      },
    ],
  },
  {
    id: 'auth',
    icon: ShieldCheck,
    label: 'Authentication & Authorization',
    color: '#f97316',
    items: [
      {
        id: 'jwt-strong-secret',
        text: 'JWT secret is at least 32 random characters, set via environment variable',
        detail: 'Generate with: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"',
      },
      {
        id: 'auth-middleware',
        text: 'All private API routes have auth middleware before the handler',
        detail: 'Pattern: router.post("/data", verifyToken, asyncHandler)  — never skip the middleware.',
      },
      {
        id: 'rate-limit',
        text: 'Rate limiting is applied to auth, signup, and AI endpoints',
        detail: 'Install: npm i express-rate-limit  •  Apply: app.use(\'/api/auth\', rateLimit({ max: 10 }))',
      },
      {
        id: 'https-only',
        text: 'App is served over HTTPS in production (TLS certificate in place)',
        detail: 'Use a platform with automatic TLS (Vercel, Railway, Render) or set up certbot + nginx.',
      },
    ],
  },
  {
    id: 'data',
    icon: Database,
    label: 'Data & Input Safety',
    color: '#eab308',
    items: [
      {
        id: 'parameterized',
        text: 'SQL queries use parameterized statements, not string interpolation',
        detail: 'Bad: db.query("SELECT * FROM users WHERE id = " + id)  •  Good: db.query("SELECT * FROM users WHERE id = $1", [id])',
      },
      {
        id: 'mongo-validate',
        text: 'MongoDB queries sanitize req.body before use (no direct object pass-through)',
        detail: 'Use: const { email } = req.body instead of User.find' + 'One(req.body). Validate with Zod or Joi.',
      },
      {
        id: 'upload-validate',
        text: 'File uploads validate MIME type, extension, and maximum size',
        detail: 'Multer options: limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (req, file, cb) => { /* check MIME */ }',
      },
      {
        id: 'no-eval',
        text: 'No ev' + 'al(), the Function constructor, or setTimeout(string) in code',
        detail: 'Search your codebase: grep -r "ev' + 'al(" src/  •  Replace with JSON.parse() or a lookup table.',
      },
    ],
  },
  {
    id: 'frontend',
    icon: Globe,
    label: 'Frontend Exposure',
    color: '#10b981',
    items: [
      {
        id: 'no-keys-in-js',
        text: 'No API keys or credentials exist anywhere in the built JS bundle',
        detail: 'Check: grep -r "sk-\\|AIza\\|api_key" dist/  •  All private API calls should go through your backend.',
      },
      {
        id: 'cors-locked',
        text: 'CORS is restricted to your frontend domain (not *)',
        detail: 'Set: origin: process.env.FRONTEND_ORIGIN  •  Never use co' + 'rs() with no arguments in production.',
      },
      {
        id: 'error-safe',
        text: 'API errors return generic messages (no stack traces or internal details)',
        detail: 'In production error handler: res.status(500).json({ message: "Something went wrong" }) — log details server-side only.',
      },
    ],
  },
  {
    id: 'deployment',
    icon: Package,
    label: 'Deployment Hygiene',
    color: '#3b82f6',
    items: [
      {
        id: 'lockfile',
        text: 'package-lock.json or yarn.lock is committed and up-to-date',
        detail: 'Run: npm install  then commit the generated package-lock.json with every dependency update.',
      },
      {
        id: 'npm-audit',
        text: 'npm audit (or yarn audit) shows zero critical or high vulnerabilities',
        detail: 'Run: npm audit  •  Fix: npm audit fix  •  Review manually if auto-fix is not available.',
      },
      {
        id: 'node-env',
        text: 'NODE_ENV=production is set in the deployment environment',
        detail: 'This disables verbose error messages, debug middleware, and dev-only dependencies.',
      },
    ],
  },
]

function ChecklistItem({ item, checked, onToggle }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className={`checklist-item ${checked ? 'checked' : ''}`}>
      <div className="checklist-row">
        <button
          className="checklist-check"
          type="button"
          onClick={() => onToggle(item.id)}
          aria-pressed={checked}
          aria-label={item.text}
        >
          {checked ? <CheckSquare size={20} /> : <Square size={20} />}
        </button>
        <span className="checklist-text" onClick={() => setExpanded((x) => !x)}>
          {item.text}
        </span>
        <button
          className="checklist-expand"
          type="button"
          onClick={() => setExpanded((x) => !x)}
          aria-expanded={expanded}
          aria-label="Toggle detail"
        >
          {expanded ? '−' : '+'}
        </button>
      </div>
      {expanded && (
        <div className="checklist-detail">
          <code>{item.detail}</code>
        </div>
      )}
    </div>
  )
}

function LaunchChecklist() {
  const [checks, setChecks] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      return stored ? JSON.parse(stored) : {}
    } catch {
      return {}
    }
  })

  const allItems = CATEGORIES.flatMap((c) => c.items)
  const total = allItems.length
  const done = allItems.filter((i) => checks[i.id]).length
  const pct = total === 0 ? 0 : Math.round((done / total) * 100)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(checks))
    } catch {}
  }, [checks])

  function toggle(id) {
    setChecks((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  function resetAll() {
    setChecks({})
  }

  return (
    <main className="checklist-page app-shell">
      {/* Header */}
      <div className="checklist-hero">
        <div>
          <p className="eyebrow">Pre-Launch</p>
          <h1>Launch Readiness Checklist</h1>
          <p className="checklist-sub">
            15 essential security checks before you ship your vibe-coded app to real users.
            Tick each item as you fix it — progress is saved automatically.
          </p>
        </div>

        {/* Score ring */}
        <div className="checklist-score-wrap">
          <svg className="checklist-score-svg" viewBox="0 0 100 100" aria-hidden="true">
            <circle className="score-ring-track" cx="50" cy="50" r="42" />
            <circle
              className={`score-ring-fill ${pct >= 90 ? 'good-stroke' : pct >= 60 ? 'warning-stroke' : 'critical-stroke'}`}
              cx="50" cy="50" r="42"
              style={{
                strokeDasharray: `${2 * Math.PI * 42}`,
                strokeDashoffset: `${2 * Math.PI * 42 * (1 - pct / 100)}`,
                transition: 'stroke-dashoffset 0.5s ease'
              }}
            />
          </svg>
          <div className="checklist-score-inner">
            <span className="score-ring-number">{pct}%</span>
            <span className="checklist-score-label">{done}/{total}</span>
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="checklist-progress-track">
        <div
          className="checklist-progress-fill"
          style={{ width: `${pct}%` }}
        />
      </div>

      {pct === 100 && (
        <div className="checklist-complete-banner">
          <Trophy size={20} />
          <span>All items checked — your app is ready to launch! Run the scanner one more time to confirm.</span>
        </div>
      )}

      {/* Reset button */}
      <div className="checklist-toolbar">
        <span className="checklist-status">
          {done} of {total} items complete
        </span>
        <button
          className="secondary-button"
          type="button"
          onClick={resetAll}
          aria-label="Reset all checklist items"
        >
          <RotateCcw size={14} />
          Reset
        </button>
      </div>

      {/* Categories */}
      <div className="checklist-categories">
        {CATEGORIES.map((cat) => {
          const CatIcon = cat.icon
          const catDone = cat.items.filter((i) => checks[i.id]).length
          return (
            <section key={cat.id} className="checklist-category">
              <div className="checklist-cat-header" style={{ '--cat-color': cat.color }}>
                <span className="checklist-cat-icon">
                  <CatIcon size={18} />
                </span>
                <h2>{cat.label}</h2>
                <span className="checklist-cat-count">
                  {catDone}/{cat.items.length}
                </span>
              </div>
              <div className="checklist-items">
                {cat.items.map((item) => (
                  <ChecklistItem
                    key={item.id}
                    item={item}
                    checked={!!checks[item.id]}
                    onToggle={toggle}
                  />
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </main>
  )
}

export default LaunchChecklist
