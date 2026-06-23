import { LockKeyhole, Moon, Sun, ClipboardList, ScanLine } from 'lucide-react'

function TopBar({ page, setPage, theme, onToggleTheme }) {
  return (
    <header className="topbar">
      <div className="brand-mark">
        <LockKeyhole size={22} strokeWidth={2.5} />
      </div>
      <div className="brand-text">
        <p className="eyebrow">MVP Scanner for AI-Built Apps</p>
        <h1>Vibe-Code Security Scanner</h1>
      </div>

      {/* Nav tabs */}
      <nav className="topbar-nav" aria-label="Main navigation">
        <button
          id="nav-scanner"
          type="button"
          className={`nav-tab ${page === 'scanner' ? 'active' : ''}`}
          onClick={() => setPage('scanner')}
          aria-current={page === 'scanner' ? 'page' : undefined}
        >
          <ScanLine size={15} />
          Scanner
        </button>
        <button
          id="nav-checklist"
          type="button"
          className={`nav-tab ${page === 'checklist' ? 'active' : ''}`}
          onClick={() => setPage('checklist')}
          aria-current={page === 'checklist' ? 'page' : undefined}
        >
          <ClipboardList size={15} />
          Launch Checklist
        </button>
      </nav>

      {/* Theme toggle */}
      <button
        id="theme-toggle-btn"
        type="button"
        className="theme-toggle"
        onClick={onToggleTheme}
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
      >
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>
    </header>
  )
}

export default TopBar
