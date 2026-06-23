import { useState, useEffect, useCallback } from 'react'
import { CheckCircle2, Copy, Check, Search, Sparkles, Loader2, Brain, AlertTriangle } from 'lucide-react'
import { severityLabels, severityOrder, API_URL } from '../constants/scan'

// ── Copy button ───────────────────────────────────────────────────────────────
function CopyButton({ text, label = 'Copy' }) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      const el = document.createElement('textarea')
      el.value = text
      el.style.position = 'fixed'
      el.style.opacity = '0'
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <button
      type="button"
      className={`copy-btn ${copied ? 'copied' : ''}`}
      onClick={handleCopy}
      aria-label={copied ? 'Copied!' : label}
      title={copied ? 'Copied!' : label}
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
      {copied ? 'Copied!' : label}
    </button>
  )
}

// ── AI Explain panel ──────────────────────────────────────────────────────────
function AiExplainPanel({ finding, aiEnabled }) {
  const [state, setState] = useState('idle') // idle | loading | done | error
  const [result, setResult] = useState(null)

  const explain = useCallback(async () => {
    setState('loading')
    try {
      const res = await fetch(`${API_URL}/api/explain`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title:    finding.title,
          severity: finding.severity,
          category: finding.category,
          file:     finding.file,
          line:     finding.line,
          evidence: finding.evidence,
          why:      finding.why,
          fix:      finding.fix
        })
      })
      const data = await res.json()
      setResult(data)
      setState('done')
    } catch {
      setState('error')
    }
  }, [finding])

  if (state === 'idle') {
    return (
      <button
        type="button"
        className="ai-explain-btn"
        onClick={explain}
        title={aiEnabled ? 'Get AI-powered explanation' : 'Get explanation (AI offline — showing standard fix)'}
      >
        <Brain size={14} />
        {aiEnabled ? '✨ AI Fix' : 'Explain'}
      </button>
    )
  }

  if (state === 'loading') {
    return (
      <div className="ai-explain-loading">
        <Loader2 size={14} className="spin" />
        <span>Generating AI explanation…</span>
      </div>
    )
  }

  if (state === 'error') {
    return (
      <div className="ai-explain-error">
        <AlertTriangle size={13} />
        AI unavailable — see standard fix above.
      </div>
    )
  }

  // done
  return (
    <div className="ai-explain-result">
      <div className="ai-explain-header">
        <span className="ai-badge">
          {result?.isAiGenerated ? '✨ AI Explanation' : '📋 Explanation'}
        </span>
        <button
          type="button"
          className="ai-explain-reset"
          onClick={() => { setState('idle'); setResult(null) }}
          title="Dismiss"
        >×</button>
      </div>

      {result?.riskSummary && (
        <div className="ai-risk-summary">
          <AlertTriangle size={13} />
          <strong>Risk:</strong> {result.riskSummary}
        </div>
      )}

      <p className="ai-explanation-text">{result?.explanation}</p>

      {result?.codeFix && (
        <div className="ai-code-fix">
          <div className="ai-code-fix-header">
            <strong>Copy-paste fix</strong>
            <CopyButton text={result.codeFix} label="Copy" />
          </div>
          <pre><code>{result.codeFix}</code></pre>
        </div>
      )}
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────
function FindingsSection({
  result,
  categories,
  filteredFindings,
  query,
  setQuery,
  severityFilter,
  setSeverityFilter,
  categoryFilter,
  setCategoryFilter,
  aiEnabled
}) {
  const totalFindings = result?.findings.length ?? 0
  const hasActiveFilters =
    query.trim() !== '' || severityFilter !== 'all' || categoryFilter !== 'all'

  return (
    <section className="findings-section" aria-label="Findings" id="findings-section">
      {/* Header */}
      <div className="findings-header">
        <div>
          <p className="eyebrow">Findings</p>
          <h2>
            {result
              ? `${filteredFindings.length} of ${totalFindings} issue${totalFindings !== 1 ? 's' : ''} shown`
              : 'No scan yet'}
          </h2>
        </div>
        {result && (
          <p className="scan-meta">
            {result.scannedFiles} files scanned ·{' '}
            {new Date(result.scannedAt).toLocaleTimeString()}
          </p>
        )}
      </div>

      {/* Filters */}
      {result && (
        <div className="finding-toolbar">
          <div className="search-row">
            <Search size={16} aria-hidden="true" />
            <input
              id="findings-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, file, evidence, or fix…"
              aria-label="Search findings"
            />
          </div>

          <select
            id="severity-filter"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            aria-label="Filter by severity"
          >
            <option value="all">All severities</option>
            {severityOrder.map((s) => (
              <option value={s} key={s}>{severityLabels[s]}</option>
            ))}
          </select>

          <select
            id="category-filter"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="all">All categories</option>
            {categories.map((cat) => (
              <option value={cat} key={cat}>{cat}</option>
            ))}
          </select>
        </div>
      )}

      {/* Empty states */}
      {!result && (
        <div className="empty-state">
          <Sparkles size={22} />
          <p>Paste a local project path or public GitHub repo above to generate a security report.</p>
        </div>
      )}

      {result && totalFindings === 0 && (
        <div className="empty-state success">
          <CheckCircle2 size={22} />
          <p>No matching issues found by the current MVP rules. Great job!</p>
        </div>
      )}

      {result && totalFindings > 0 && filteredFindings.length === 0 && (
        <div className="no-results-state">
          No findings match your current filters.{' '}
          {hasActiveFilters && (
            <button
              style={{ background: 'none', border: 'none', color: 'var(--accent)', fontWeight: 700, cursor: 'pointer', font: 'inherit', padding: 0 }}
              onClick={() => { setQuery(''); setSeverityFilter('all'); setCategoryFilter('all') }}
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {/* Findings list */}
      <div className="findings-list">
        {filteredFindings.map((finding, idx) => (
          <article className="finding-card" key={finding.id} style={{ animationDelay: `${Math.min(idx * 0.06, 0.6)}s` }}>
            <div className="finding-header">
              <span className={`badge ${finding.severity}`}>{finding.severity}</span>
              <span className="category-tag">{finding.category}</span>
              <div className="finding-actions-row">
                <AiExplainPanel finding={finding} aiEnabled={aiEnabled} />
              </div>
            </div>

            <h3>{finding.title}</h3>

            <div className="finding-location-row">
              <code className="location">{finding.file}:{finding.line}</code>
              <CopyButton text={`${finding.file}:${finding.line}`} label="Copy path" />
            </div>

            <div className="finding-evidence-wrap">
              <code>{finding.evidence}</code>
              <CopyButton text={finding.evidence} label="Copy evidence" />
            </div>

            <p className="finding-why">{finding.why}</p>

            <div className="fix-box">
              <div className="fix-box-header">
                <strong>Suggested Fix</strong>
                <CopyButton text={finding.fix} label="Copy fix" />
              </div>
              <p>{finding.fix}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

export default FindingsSection
