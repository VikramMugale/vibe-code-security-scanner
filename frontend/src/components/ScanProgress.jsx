import { useEffect, useState } from 'react'
import { CheckCircle2, Circle, Loader2 } from 'lucide-react'

const STEPS = [
  { id: 'init',  label: 'Initialising scan',          duration: 600 },
  { id: 'clone', label: 'Cloning / reading files',     duration: 2200 },
  { id: 'rules', label: 'Applying security rules',     duration: 1800 },
  { id: 'deps',  label: 'Checking dependencies',       duration: 1400 },
  { id: 'build', label: 'Building report',             duration: 800 },
]

const STEPS_LOCAL = [
  { id: 'init',  label: 'Initialising scan',          duration: 400 },
  { id: 'files', label: 'Reading project files',       duration: 1200 },
  { id: 'rules', label: 'Applying security rules',     duration: 1600 },
  { id: 'deps',  label: 'Checking dependencies',       duration: 1000 },
  { id: 'build', label: 'Building report',             duration: 600 },
]

function ScanProgress({ loading, mode }) {
  const steps = mode === 'github' ? STEPS : STEPS_LOCAL
  const [currentStep, setCurrentStep] = useState(0)
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    if (!loading) {
      setCurrentStep(0)
      setElapsed(0)
      return
    }

    let stepIndex = 0
    setCurrentStep(0)
    setElapsed(0)

    // Advance through steps based on cumulative durations
    const timers = []
    let cumulative = 0

    steps.forEach((step, i) => {
      cumulative += step.duration
      const t = setTimeout(() => {
        setCurrentStep(i + 1)
      }, cumulative)
      timers.push(t)
    })

    // Elapsed counter ticks every second
    const interval = setInterval(() => {
      setElapsed((prev) => prev + 1)
    }, 1000)

    return () => {
      timers.forEach(clearTimeout)
      clearInterval(interval)
    }
  }, [loading])

  if (!loading) return null

  const progressPct = Math.min((currentStep / steps.length) * 100, 95)

  return (
    <div className="scan-progress-wrap" aria-live="polite">
      <div className="scan-progress-header">
        <span className="scan-progress-label">
          <Loader2 size={15} className="spin" />
          {currentStep < steps.length ? steps[currentStep]?.label : 'Finalising…'}
        </span>
        <span className="scan-progress-elapsed">{elapsed}s</span>
      </div>

      {/* Progress bar */}
      <div className="scan-progress-track" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
        <div className="scan-progress-fill" style={{ width: `${progressPct}%` }} />
      </div>

      {/* Step list */}
      <ol className="scan-step-list">
        {steps.map((step, i) => {
          const done    = i < currentStep
          const active  = i === currentStep
          const pending = i > currentStep
          return (
            <li
              key={step.id}
              className={`scan-step ${done ? 'done' : active ? 'active' : 'pending'}`}
            >
              {done
                ? <CheckCircle2 size={14} />
                : active
                ? <Loader2 size={14} className="spin" />
                : <Circle size={14} />}
              {step.label}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export default ScanProgress
