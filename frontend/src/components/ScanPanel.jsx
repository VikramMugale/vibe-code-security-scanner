import { FolderSearch, GitBranch, Loader2, ShieldCheck } from 'lucide-react'

function ScanPanel({
  mode,
  setMode,
  projectPath,
  setProjectPath,
  githubUrl,
  setGithubUrl,
  loading,
  error,
  onSubmit,
}) {
  const activeValue = mode === 'local' ? projectPath : githubUrl
  const activeLabel = mode === 'local' ? 'Project folder path' : 'Public GitHub repository URL'
  const activePlaceholder =
    mode === 'local'
      ? 'C:\\Users\\YourName\\Desktop\\my-app'
      : 'https://github.com/owner/repo'
  const ActiveInputIcon = mode === 'local' ? FolderSearch : GitBranch

  return (
    <section className="scan-panel">
      <div className="scan-copy">
        <div>
          <p className="eyebrow">Launch Readiness</p>
          <h2>Is your project safe enough to ship?</h2>
        </div>
        <p>
          Scan a local folder or public GitHub repo for beginner-friendly security
          risks — exposed secrets, weak JWT setup, open CORS, injection patterns,
          unsafe uploads, dependency hygiene issues, and missing abuse protection.
        </p>
      </div>

      <form className="scan-form" onSubmit={onSubmit} id="scan-form">
        <div className="mode-toggle" role="tablist" aria-label="Scan mode">
          <button
            id="mode-local"
            type="button"
            role="tab"
            aria-selected={mode === 'local'}
            className={mode === 'local' ? 'active' : ''}
            onClick={() => setMode('local')}
          >
            <FolderSearch size={15} />
            Local Folder
          </button>
          <button
            id="mode-github"
            type="button"
            role="tab"
            aria-selected={mode === 'github'}
            className={mode === 'github' ? 'active' : ''}
            onClick={() => setMode('github')}
          >
            <GitBranch size={15} />
            GitHub Repo
          </button>
        </div>

        <label htmlFor="scanInput">{activeLabel}</label>
        <div className="input-row">
          <ActiveInputIcon size={18} aria-hidden="true" />
          <input
            id="scanInput"
            value={activeValue}
            onChange={(e) => {
              if (mode === 'local') setProjectPath(e.target.value)
              else setGithubUrl(e.target.value)
            }}
            placeholder={activePlaceholder}
            spellCheck="false"
            autoComplete="off"
          />
        </div>

        <button
          id="scan-submit-btn"
          className="primary-button"
          type="submit"
          disabled={loading || !activeValue.trim()}
        >
          {loading ? <Loader2 className="spin" size={17} /> : <ShieldCheck size={17} />}
          {loading
            ? mode === 'github'
              ? 'Cloning & scanning…'
              : 'Scanning…'
            : mode === 'github'
            ? 'Clone & Scan'
            : 'Run Scan'}
        </button>

        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}
      </form>
    </section>
  )
}

export default ScanPanel
