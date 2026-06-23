import { useState } from 'react'
import { FileJson, FileCode, Share2, Check, Printer } from 'lucide-react'

function ReportBrief({ summary, canExportSarif, onExportJson, onExportSarif, onExportPdf, reportId }) {
  const [linkCopied, setLinkCopied] = useState(false)

  if (!summary) return null

  async function handleShare() {
    const url = new URL(window.location.href)
    url.searchParams.set('report', reportId)
    const shareUrl = url.toString()

    try {
      await navigator.clipboard.writeText(shareUrl)
    } catch {
      const el = document.createElement('input')
      el.value = shareUrl
      document.body.appendChild(el)
      el.select()
      document.execCommand('copy')
      document.body.removeChild(el)
    }

    window.history.replaceState(null, '', url.toString())
    setLinkCopied(true)
    setTimeout(() => setLinkCopied(false), 3000)
  }

  return (
    <section className="report-brief" aria-label="Executive summary" id="report-brief">
      <div className="report-brief-text">
        <p className="eyebrow">Executive Summary</p>
        <h2>{summary}</h2>
      </div>
      <div className="report-brief-actions">
        <button
          id="share-report-btn"
          className="secondary-button"
          type="button"
          onClick={handleShare}
          disabled={!reportId}
          aria-label="Copy shareable report link"
        >
          {linkCopied ? <Check size={16} /> : <Share2 size={16} />}
          {linkCopied ? 'Link copied!' : 'Share'}
        </button>
        <button
          id="export-pdf-btn"
          className="secondary-button"
          type="button"
          onClick={onExportPdf}
          disabled={!summary}
          aria-label="Export report as PDF"
        >
          <Printer size={16} />
          Export PDF
        </button>
        <button
          id="export-json-btn"
          className="secondary-button"
          type="button"
          onClick={onExportJson}
          aria-label="Export report as JSON"
        >
          <FileJson size={16} />
          Export JSON
        </button>
        <button
          id="export-sarif-btn"
          className="secondary-button"
          type="button"
          onClick={onExportSarif}
          disabled={!canExportSarif}
          aria-label="Export report as SARIF"
        >
          <FileCode size={16} />
          Export SARIF
        </button>
      </div>
    </section>
  )
}

export default ReportBrief
