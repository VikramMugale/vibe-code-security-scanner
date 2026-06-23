import { Clock3, Loader2, Trash2 } from 'lucide-react'

function HistoryPanel({ reports, reportsLoading, activeReportId, onRefresh, onSelectReport, onDeleteReport }) {
  return (
    <section className="history-panel" aria-label="Scan history">
      <div className="section-heading compact">
        <div>
          <p className="eyebrow">Scan History</p>
          <h2>Recent Reports</h2>
        </div>
        <button
          id="refresh-reports-btn"
          className="secondary-button"
          type="button"
          onClick={onRefresh}
          disabled={reportsLoading}
          aria-label="Refresh report list"
        >
          {reportsLoading
            ? <Loader2 className="spin" size={16} />
            : <Clock3 size={16} />}
          {reportsLoading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {reports.length === 0 && !reportsLoading && (
        <div className="empty-history">
          No saved reports yet. Run a scan to create one.
        </div>
      )}

      {reports.length === 0 && reportsLoading && (
        <div className="empty-history">
          Loading reports…
        </div>
      )}

      <div className="history-list" role="list">
        {reports.map((report, idx) => (
          <div
            className={`history-item${activeReportId === report.id ? ' active' : ''}`}
            key={report.id}
            role="listitem"
            style={{ animationDelay: `${idx * 0.05}s` }}
          >
            <button
              className="history-item-main"
              type="button"
              onClick={() => onSelectReport(report.id)}
              aria-pressed={activeReportId === report.id}
            >
              <span>
                <strong>{report.source?.label || report.id}</strong>
                <small>{new Date(report.scannedAt).toLocaleString()}</small>
              </span>
              <span className="history-score" aria-label={`Score: ${report.score}`}>
                {report.score}
              </span>
              <span>{report.findingCount} issue{report.findingCount !== 1 ? 's' : ''}</span>
            </button>

            <button
              className="history-delete-btn"
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onDeleteReport(report.id)
              }}
              aria-label={`Delete report for ${report.source?.label || report.id}`}
              title="Delete report"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}

export default HistoryPanel
