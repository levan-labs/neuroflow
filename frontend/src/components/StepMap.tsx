import { translations } from '../i18n/translations'
import type { Language, MicroTask } from '../types'

interface StepMapProps {
  lang?: Language
  tasks: MicroTask[]
  getTaskText: (task: MicroTask) => string
  onDone: (taskId: string) => void
  onSplit: (taskId: string) => void
  isSplitting: boolean
  /** Optional meta line under the current step (e.g. "5 min · +10 XP"). */
  getTaskMeta?: (task: MicroTask) => string | undefined
  /** Optional start action; when provided, a Start button appears next to Done. */
  onStart?: (taskId: string) => void
  startLabel?: string
  isRunning?: boolean
  /** Optional labels so the map can speak the language of quests instead of steps. */
  labels?: {
    done: string
    now: string
    next: string
    doneCount: (count: number) => string
    nothingYet: string
    nothingNext: string
    moreAfter: (count: number) => string
    allDone: string
    allDoneHint: string
  }
}

export function StepMap({
  lang = 'ka',
  tasks,
  getTaskText,
  onDone,
  onSplit,
  isSplitting,
  getTaskMeta,
  onStart,
  startLabel,
  isRunning = false,
  labels,
}: StepMapProps) {
  const base = translations[lang]?.stepMap || translations.ka.stepMap
  const t = { ...base, ...labels }

  const doneTasks = tasks.filter((task) => task.completed)
  const openTasks = tasks.filter((task) => !task.completed)
  const lastDone = doneTasks[doneTasks.length - 1]
  const current = openTasks[0]
  const next = openTasks[1]
  const remainingAfterNext = Math.max(0, openTasks.length - 2)

  return (
    <section className="step-map" aria-label={t.mapLabel}>
      {/* Blocks keep fixed positions so the eye can follow each change */}
      <div className="step-map-track">
        <div className="step-block step-done">
          <span className="step-label">✓ {t.done}</span>
          <span className="step-body">
            {doneTasks.length > 0 ? t.doneCount(doneTasks.length) : t.nothingYet}
          </span>
          {lastDone && <small className="step-hint">{getTaskText(lastDone)}</small>}
        </div>

        <span className="step-arrow" aria-hidden="true">→</span>

        <div className="step-block step-now" aria-current="step" aria-live="polite">
          <span className="step-label">📍 {t.now}</span>
          <span className="step-body step-now-text">
            {current ? getTaskText(current) : t.allDone}
          </span>
          {current && getTaskMeta?.(current) && (
            <small className="step-meta">{getTaskMeta(current)}</small>
          )}
          {!current && <small className="step-hint">{t.allDoneHint}</small>}
        </div>

        <span className="step-arrow" aria-hidden="true">→</span>

        <div className="step-block step-next">
          <span className="step-label">○ {t.next}</span>
          <span className="step-body">
            {next ? getTaskText(next) : current ? t.nothingNext : '—'}
          </span>
          {remainingAfterNext > 0 && (
            <small className="step-hint">{t.moreAfter(remainingAfterNext)}</small>
          )}
        </div>
      </div>

      {current && (
        <div className="step-map-actions">
          {onStart && (
            <button
              type="button"
              className={`step-start-btn ${isRunning ? 'running' : ''}`}
              onClick={() => onStart(current.id)}
              disabled={isSplitting || isRunning}
            >
              {startLabel}
            </button>
          )}
          <button
            type="button"
            className="step-done-btn"
            onClick={() => onDone(current.id)}
            disabled={isSplitting}
          >
            {t.doneBtn}
          </button>
          <button
            type="button"
            className="step-split-btn"
            onClick={() => onSplit(current.id)}
            disabled={isSplitting}
          >
            {isSplitting ? t.splitting : t.splitBtn}
          </button>
        </div>
      )}
    </section>
  )
}
