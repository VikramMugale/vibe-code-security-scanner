function InsightGrid({ result }) {
  if (!result) return null

  return (
    <section className="insight-grid" aria-label="Risk insights">
      {/* Category Summary */}
      <article className="insight-panel">
        <div className="section-heading compact">
          <div>
            <p className="eyebrow">Risk Areas</p>
            <h2>Category Summary</h2>
          </div>
        </div>
        <div className="category-list">
          {result.categorySummary.length === 0 && (
            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
              No categories to show.
            </p>
          )}
          {result.categorySummary.map((cat, idx) => (
            <div className="category-row" key={cat.category} style={{ animationDelay: `${idx * 0.05}s` }}>
              <strong>{cat.category}</strong>
              <span>{cat.total} total</span>
              <div className="sev-pills">
                {cat.critical > 0 && (
                  <span className="sev-pill critical">{cat.critical}C</span>
                )}
                {cat.high > 0 && (
                  <span className="sev-pill high">{cat.high}H</span>
                )}
                {cat.medium > 0 && (
                  <span className="sev-pill medium">{cat.medium}M</span>
                )}
                {cat.low > 0 && (
                  <span className="sev-pill low">{cat.low}L</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </article>

      {/* Remediation Plan */}
      <article className="insight-panel">
        <div className="section-heading compact">
          <div>
            <p className="eyebrow">Fix Order</p>
            <h2>Remediation Plan</h2>
          </div>
        </div>
        <div className="plan-list">
          {result.remediationPlan.length === 0 && (
            <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
              Nothing to fix — great work!
            </p>
          )}
          {result.remediationPlan.map((item, idx) => (
            <div className="plan-item" key={`${item.step}-${item.title}`} style={{ animationDelay: `${idx * 0.05}s` }}>
              <span className="plan-step-badge">{item.step}</span>
              <div className="plan-item-body">
                <strong>{item.title}</strong>
                <p>{item.fix}</p>
                <small>
                  {item.count} finding{item.count === 1 ? '' : 's'} in{' '}
                  {item.affectedFiles.join(', ')}
                </small>
              </div>
            </div>
          ))}
        </div>
      </article>
    </section>
  )
}

export default InsightGrid
