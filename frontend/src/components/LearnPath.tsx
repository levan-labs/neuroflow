import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { translations } from '../i18n/translations'
import { useLearningProgress } from '../hooks/useLearningProgress'
import { sounds } from '../utils/audio'
import { breakdownTask } from '../utils/breakdown'
import { StepMap } from './StepMap'
import type { Language, MicroTask } from '../types'

interface LearnPathProps {
  lang?: Language
  /** Called when a quest is finished, so daily progress can count it. */
  onQuestComplete?: (minutes: number) => void
}

const MINUTE_PRESETS = [5, 10, 15]

function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function LearnPath({ lang = 'ka', onQuestComplete }: LearnPathProps) {
  const t = translations[lang]?.learn || translations.ka.learn
  const {
    track,
    quests,
    progress,
    completedCount,
    totalCount,
    level,
    xpToNext,
    levelPercent,
    completeQuest,
    resetTrack,
    setAim,
    setDailyMinutes,
  } = useLearningProgress()

  const [isSplitting, setIsSplitting] = useState(false)
  const [splitQuests, setSplitQuests] = useState<Record<string, string[]>>({})
  const [completedSplitIds, setCompletedSplitIds] = useState<string[]>([])
  const [runningQuestId, setRunningQuestId] = useState<string | null>(null)
  const [secondsLeft, setSecondsLeft] = useState(0)
  const [showConfirm, setShowConfirm] = useState(false)
  // null means "not editing", so the stored aim is shown without an effect.
  const [aimDraft, setAimDraft] = useState<string | null>(null)
  const endTimeRef = useRef<number | null>(null)
  const runningMinutesRef = useRef(0)

  const questTitle = useCallback(
    (questId: string, fallback: string) => {
      const split = splitQuests[questId]
      return split && split.length > 0 ? split[0] : fallback
    },
    [splitQuests]
  )

  /** Quests flattened into the shape StepMap already understands. */
  const mapTasks: MicroTask[] = useMemo(() => {
    const flat: MicroTask[] = []
    for (const entry of quests) {
      const split = splitQuests[entry.quest.id]
      if (split && split.length > 0) {
        split.forEach((text, index) => {
          const id = `${entry.quest.id}-split-${index}`
          flat.push({
            id,
            text,
            completed: entry.completed || completedSplitIds.includes(id),
          })
        })
      } else {
        flat.push({
          id: entry.quest.id,
          text: entry.quest.title[lang] ?? entry.quest.title.en,
          completed: entry.completed,
        })
      }
    }
    return flat
  }, [quests, splitQuests, completedSplitIds, lang])

  const currentQuest = quests.find((entry) => !entry.completed)?.quest
  // The step shown in "Now" may be a split sub-step of the current quest.
  const currentTask = mapTasks.find((task) => !task.completed)

  const getTaskText = (task: MicroTask) =>
    questTitle(task.id, task.text)

  const getTaskMeta = (task: MicroTask) => {
    if (!currentQuest) return undefined
    const isCurrentQuestStep =
      task.id === currentQuest.id || task.id.startsWith(`${currentQuest.id}-split-`)
    if (!isCurrentQuestStep) return undefined
    return `${t.questMinutes(currentQuest.minutes)} · ${t.questXp(currentQuest.xp)}`
  }

  const stopTimer = useCallback(() => {
    endTimeRef.current = null
    setRunningQuestId(null)
    setSecondsLeft(0)
  }, [])

  const startTimer = (taskId: string) => {
    if (!currentQuest) return
    const minutes = currentQuest.minutes
    runningMinutesRef.current = minutes
    endTimeRef.current = Date.now() + minutes * 60 * 1000
    setSecondsLeft(minutes * 60)
    setRunningQuestId(taskId)
  }

  // Countdown for the current quest only.
  useEffect(() => {
    if (!runningQuestId) return

    const tick = () => {
      const endTime = endTimeRef.current
      if (endTime === null) return

      const remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000))
      setSecondsLeft(remaining)

      if (remaining === 0) {
        endTimeRef.current = null
        setRunningQuestId(null)
        sounds.playSessionComplete()
        setShowConfirm(true)
      }
    }

    tick()
    const interval = window.setInterval(tick, 250)
    return () => window.clearInterval(interval)
  }, [runningQuestId])

  const markDone = (taskId: string) => {
    if (taskId.includes('-split-')) {
      // A split sub-step is ticked individually; the parent quest only completes
      // once every sub-step of it is done.
      const [parentId] = taskId.split('-split-')
      const steps = splitQuests[parentId] ?? []
      const nextDone = completedSplitIds.includes(taskId)
        ? completedSplitIds
        : [...completedSplitIds, taskId]

      sounds.playTaskComplete()
      setCompletedSplitIds(nextDone)

      const allStepsDone = steps.every((_, index) =>
        nextDone.includes(`${parentId}-split-${index}`)
      )
      if (allStepsDone) {
        const quest = track.quests.find((item) => item.id === parentId)
        if (quest) {
          completeQuest(quest.id)
          onQuestComplete?.(quest.minutes)
        }
      }

      setShowConfirm(false)
      stopTimer()
      return
    }

    const quest = track.quests.find((item) => item.id === taskId)
    if (!quest) return

    sounds.playTaskComplete()
    completeQuest(quest.id)
    onQuestComplete?.(quest.minutes)
    setShowConfirm(false)
    // Finishing the quest also ends its timer: the countdown belongs to this quest only.
    stopTimer()
  }

  const confirmYes = () => {
    if (!currentTask) {
      setShowConfirm(false)
      return
    }
    markDone(currentTask.id)
  }

  const splitQuest = async (taskId: string) => {
    const parentId = taskId.includes('-split-') ? taskId.split('-split-')[0] : taskId
    const quest = track.quests.find((item) => item.id === parentId)
    if (!quest || isSplitting) return

    setIsSplitting(true)
    try {
      const { steps } = await breakdownTask(quest.title[lang] ?? quest.title.en, lang)
      setSplitQuests((previous) => ({ ...previous, [parentId]: steps }))
    } finally {
      setIsSplitting(false)
    }
  }

  const saveAim = () => {
    if (aimDraft === null) return
    setAim(aimDraft.trim())
    setAimDraft(null)
  }

  const allDone = !currentQuest
  const progressPercent =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0

  return (
    <section className="learn-card" aria-label={t.title}>
      <div className="learn-header">
        <div className="learn-header-top">
          <h3>📚 {track.name}</h3>
          <span className="learn-level">
            {t.level(level)} · {t.xpLabel(progress.xp)}
          </span>
        </div>

        <label className="learn-aim">
          <span className="learn-aim-label">{t.aimLabel}</span>
          <input
            type="text"
            value={aimDraft ?? progress.aim}
            placeholder={t.aimPlaceholder}
            onChange={(event) => setAimDraft(event.target.value)}
            onBlur={saveAim}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.currentTarget.blur()
              }
            }}
            className="learn-aim-input"
            maxLength={120}
          />
        </label>

        <div className="learn-pace">
          <span className="learn-aim-label">{t.dailyMinutesLabel}</span>
          {MINUTE_PRESETS.map((minutes) => (
            <button
              key={minutes}
              type="button"
              className={`learn-pace-btn ${progress.dailyMinutes === minutes ? 'active' : ''}`}
              onClick={() => setDailyMinutes(minutes)}
            >
              {t.minutesUnit(minutes)}
            </button>
          ))}
        </div>

        <div className="learn-xp">
          <div className="learn-xp-labels">
            <span>{t.questsDone(completedCount, totalCount)}</span>
            <span>{t.xpToNext(xpToNext)}</span>
          </div>
          <div
            className="learn-xp-track"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={t.title}
          >
            <div className="learn-xp-fill" style={{ width: `${levelPercent}%` }} />
          </div>
        </div>
      </div>

      {runningQuestId && (
        <div className="learn-timer" aria-live="polite">
          <span className="learn-timer-clock">{formatClock(secondsLeft)}</span>
          <span className="learn-timer-quest">
            📍 {currentQuest ? currentQuest.title[lang] ?? currentQuest.title.en : ''}
          </span>
        </div>
      )}

      <StepMap
        lang={lang}
        tasks={mapTasks}
        getTaskText={getTaskText}
        getTaskMeta={getTaskMeta}
        onDone={markDone}
        onSplit={splitQuest}
        isSplitting={isSplitting}
        onStart={startTimer}
        isRunning={runningQuestId !== null}
        startLabel={
          runningQuestId
            ? t.runningBtn
            : currentQuest
              ? t.startBtn(currentQuest.minutes)
              : undefined
        }
        labels={{
          done: t.doneLabel.replace('✓ ', ''),
          now: t.nowLabel.replace('📍 ', ''),
          next: t.nextLabel.replace('○ ', ''),
          // Count finished quests, not split sub-steps of a single quest.
          doneCount: () => t.questsDone(completedCount, totalCount),
          nothingYet: t.nothingYet,
          nothingNext: t.lastQuest,
          moreAfter: t.moreAfter,
          allDone: t.allDone,
          allDoneHint: t.allDoneHint,
        }}
      />

      {showConfirm && currentQuest && (
        <div className="learn-confirm" role="alertdialog" aria-live="assertive">
          <p>{t.confirmTitle}</p>
          <div className="learn-confirm-actions">
            <button type="button" className="learn-confirm-yes" onClick={confirmYes}>
              {t.confirmYes}
            </button>
            <button
              type="button"
              className="learn-confirm-no"
              onClick={() => setShowConfirm(false)}
            >
              {t.confirmNo}
            </button>
          </div>
        </div>
      )}

      <details className="all-steps">
        <summary>{t.allQuests(totalCount)}</summary>
        <ul className="task-list">
          {quests.map((entry) => (
            <li
              key={entry.quest.id}
              className={`task-item ${entry.completed ? 'completed' : ''}`}
            >
              <span className="task-checkbox-mark" aria-hidden="true">
                {entry.completed ? '✓' : '○'}
              </span>
              <span className="task-text">{entry.quest.title[lang] ?? entry.quest.title.en}</span>
              <span className="quest-meta">
                {t.questMinutes(entry.quest.minutes)} · {t.questXp(entry.quest.xp)}
              </span>
            </li>
          ))}
        </ul>

        {allDone && (
          <p className="learn-all-done" role="status">
            {t.allDone}
          </p>
        )}

        {completedCount > 0 && (
          <button
            type="button"
            className="btn-tiny clear-completed-btn"
            onClick={() => {
              if (window.confirm(t.resetConfirm)) resetTrack()
            }}
          >
            ↺ {t.resetBtn}
          </button>
        )}
      </details>
    </section>
  )
}
