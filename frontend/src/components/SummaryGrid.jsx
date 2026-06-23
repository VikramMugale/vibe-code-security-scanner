import { useEffect, useRef } from 'react'
import { AlertTriangle, CheckCircle2, ShieldCheck, ShieldX } from 'lucide-react'
import { severityLabels, severityOrder } from '../constants/scan'

const CIRCUMFERENCE = 2 * Math.PI * 45 // r=45 → ~282.7

function scoreState(score) {
  if (score >= 85) return { label: 'Launchable', icon: CheckCircle2, ring: 'good-stroke', iconClass: '' }
  if (score >= 65) return { label: 'Needs Fixes', icon: AlertTriangle, ring: 'warning-stroke', iconClass: 'warning' }
  return { label: 'Do Not Launch', icon: ShieldX, ring: 'critical-stroke', iconClass: 'critical' }
}

function ScoreRing({ score }) {
  const ringRef = useRef(null)
  const { ring } = scoreState(score ?? 0)

  useEffect(() => {
    if (!ringRef.current) return
    const offset = CIRCUMFERENCE - (score / 100) * CIRCUMFERENCE
    // Animate with a tiny delay so the transition plays after mount
    const id = requestAnimationFrame(() => {
      if (ringRef.current) ringRef.current.style.strokeDashoffset = offset
    })
    return () => cancelAnimationFrame(id)
  }, [score])

  return (
    <svg className="score-ring-svg" viewBox="0 0 100 100" aria-hidden="true">
      <circle className="score-ring-track" cx="50" cy="50" r="45" />
      <circle
        ref={ringRef}
        className={`score-ring-fill ${ring}`}
        cx="50"
        cy="50"
        r="45"
        style={{ strokeDashoffset: CIRCUMFERENCE }}
      />
    </svg>
  )
}

function SummaryGrid({ result }) {
  const meta = result ? scoreState(result.score) : { label: 'Not Scanned', icon: ShieldCheck, iconClass: '' }
  const ScoreIcon = meta.icon

  return (
    <section className="summary-grid" aria-label="Scan summary">
      {/* Score Tile */}
      <article className="score-tile">
        <div className="score-ring-wrap">
          <ScoreRing score={result?.score ?? 0} />
          <div className="score-ring-inner">
            {result ? (
              <span className="score-ring-number">{result.score}</span>
            ) : (
              <ScoreIcon
                size={28}
                className={`score-ring-icon ${meta.iconClass}`}
              />
            )}
          </div>
        </div>

        <div className="score-tile-info">
          <p className="eyebrow">Security Score</p>
          <h2>{meta.label}</h2>
          <p>
            {result
              ? result.launchReadiness
              : 'Run a scan to get a launch-readiness verdict.'}
          </p>
          {result?.source && (
            <p className="source-line">
              Source: {result.source.label}
            </p>
          )}
        </div>
      </article>

      {/* Severity metric tiles */}
      {severityOrder.map((severity) => (
        <article className={`metric ${severity}`} key={severity}>
          <span>{severityLabels[severity]}</span>
          <strong>{result?.severityCounts?.[severity] ?? 0}</strong>
        </article>
      ))}
    </section>
  )
}

export default SummaryGrid
