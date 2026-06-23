import { useEffect, useMemo, useState } from 'react'
import './App.css'
import FindingsSection from './components/FindingsSection'
import HistoryPanel from './components/HistoryPanel'
import InsightGrid from './components/InsightGrid'
import LaunchChecklist from './components/LaunchChecklist'
import ReportBrief from './components/ReportBrief'
import ScanPanel from './components/ScanPanel'
import ScanProgress from './components/ScanProgress'
import SummaryGrid from './components/SummaryGrid'
import TopBar from './components/TopBar'
import { API_URL } from './constants/scan'

// ── Theme helper ─────────────────────────────────────────────────────────────
function getInitialTheme() {
  try {
    return localStorage.getItem('vibe-scanner-theme') || 'dark'
  } catch {
    return 'dark'
  }
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme)
  try {
    localStorage.setItem('vibe-scanner-theme', theme)
  } catch {}
}

function App() {
  const [page, setPage] = useState('scanner')
  const [theme, setTheme] = useState(getInitialTheme)
  const [aiEnabled, setAiEnabled] = useState(false)
  const [mode, setMode] = useState('local')
  const [projectPath, setProjectPath] = useState('')
  const [githubUrl, setGithubUrl] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [reports, setReports] = useState([])
  const [reportsLoading, setReportsLoading] = useState(false)
  const [severityFilter, setSeverityFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [query, setQuery] = useState('')

  // Apply theme on mount and on change
  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  // Check if Gemini AI is available
  useEffect(() => {
    fetch(`${API_URL}/api/explain/status`)
      .then((r) => r.json())
      .then((d) => setAiEnabled(d.enabled))
      .catch(() => setAiEnabled(false))
  }, [])

  function toggleTheme() {
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
  }

  // Load report from ?report= URL param on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const reportId = params.get('report')
    if (reportId) {
      loadReport(reportId)
    }
  }, [])

  useEffect(() => {
    refreshReports()
  }, [])

  async function refreshReports() {
    setReportsLoading(true)
    try {
      const response = await fetch(`${API_URL}/api/reports`)
      const payload = await response.json()
      setReports(payload.reports || [])
    } catch {
      setReports([])
    } finally {
      setReportsLoading(false)
    }
  }

  async function deleteReport(reportId) {
    try {
      const response = await fetch(`${API_URL}/api/reports/${reportId}`, {
        method: 'DELETE',
      })
      if (!response.ok) return

      // Remove from local state immediately (optimistic update)
      setReports((prev) => prev.filter((r) => r.id !== reportId))

      // Clear active result if it was the deleted report
      if (result?.id === reportId) {
        setResult(null)
        setError('')
        // Clean URL param
        const url = new URL(window.location.href)
        url.searchParams.delete('report')
        window.history.replaceState(null, '', url.toString())
      }
    } catch (err) {
      console.error('Delete failed:', err)
    }
  }

  const categories = useMemo(() => {
    if (!result) return []
    return [...new Set(result.findings.map((f) => f.category))]
  }, [result])

  const filteredFindings = useMemo(() => {
    if (!result) return []
    const q = query.trim().toLowerCase()
    return result.findings.filter((finding) => {
      const matchesSeverity = severityFilter === 'all' || finding.severity === severityFilter
      const matchesCategory = categoryFilter === 'all' || finding.category === categoryFilter
      const searchable = `${finding.title} ${finding.category} ${finding.file} ${finding.evidence} ${finding.fix}`.toLowerCase()
      const matchesQuery = !q || searchable.includes(q)
      return matchesSeverity && matchesCategory && matchesQuery
    })
  }, [categoryFilter, query, result, severityFilter])

  function exportJson() {
    if (!result) return
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const safeName = (result.source?.label || 'security-report').replace(/[^a-z0-9-_]+/gi, '-')
    link.href = url
    link.download = `${safeName}-security-report.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  function exportPdf() {
    if (!result) return
    // Set a print-specific title then trigger browser print dialog
    const prev = document.title
    const safeName = result.source?.label || 'security-report'
    document.title = `Security Report — ${safeName}`
    window.print()
    document.title = prev
  }

  async function exportSarif() {
    if (!result?.id) return
    try {
      const response = await fetch(`${API_URL}/api/reports/${result.id}/sarif`)
      if (!response.ok) return
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      const safeName = (result.source?.label || result.id).replace(/[^a-z0-9-_]+/gi, '-')
      link.href = url
      link.download = `${safeName}.sarif.json`
      link.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error('SARIF export error:', err)
    }
  }

  async function loadReport(reportId) {
    setError('')
    try {
      const response = await fetch(`${API_URL}/api/reports/${reportId}`)
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.message || 'Could not load report.')
      setResult(payload)
      setQuery('')
      setSeverityFilter('all')
      setCategoryFilter('all')
    } catch (loadError) {
      setError(loadError.message)
    }
  }

  async function runScan(event) {
    event.preventDefault()
    setError('')
    setResult(null)
    setLoading(true)

    // Clear any stale ?report= param from URL
    const url = new URL(window.location.href)
    url.searchParams.delete('report')
    window.history.replaceState(null, '', url.toString())

    try {
      const response = await fetch(`${API_URL}/api/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          projectPath: mode === 'local' ? projectPath : undefined,
          githubUrl: mode === 'github' ? githubUrl : undefined,
        }),
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.message || 'Scan failed.')
      setResult(payload)
      refreshReports()
      // Scroll to results after a brief delay for animations
      setTimeout(() => {
        document.getElementById('report-brief')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 200)
    } catch (scanError) {
      setResult(null)
      setError(scanError.message)
    } finally {
      setLoading(false)
    }
  }

  if (page === 'checklist') {
    return (
      <>
        <TopBar
          page={page}
          setPage={setPage}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        <LaunchChecklist />
      </>
    )
  }

  return (
    <main className="app-shell">
      <TopBar
        page={page}
        setPage={setPage}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <ScanPanel
        mode={mode}
        setMode={setMode}
        projectPath={projectPath}
        setProjectPath={setProjectPath}
        githubUrl={githubUrl}
        setGithubUrl={setGithubUrl}
        loading={loading}
        error={error}
        onSubmit={runScan}
      />

      <ScanProgress loading={loading} mode={mode} />

      <ReportBrief
        summary={result?.executiveSummary}
        canExportSarif={Boolean(result?.id)}
        onExportJson={exportJson}
        onExportSarif={exportSarif}
        onExportPdf={exportPdf}
        reportId={result?.id}
      />

      <HistoryPanel
        reports={reports}
        reportsLoading={reportsLoading}
        activeReportId={result?.id}
        onRefresh={refreshReports}
        onSelectReport={loadReport}
        onDeleteReport={deleteReport}
      />

      <SummaryGrid result={result} />
      <InsightGrid result={result} />

      <FindingsSection
        result={result}
        categories={categories}
        filteredFindings={filteredFindings}
        query={query}
        setQuery={setQuery}
        severityFilter={severityFilter}
        setSeverityFilter={setSeverityFilter}
        categoryFilter={categoryFilter}
        setCategoryFilter={setCategoryFilter}
        aiEnabled={aiEnabled}
      />
    </main>
  )
}

export default App
