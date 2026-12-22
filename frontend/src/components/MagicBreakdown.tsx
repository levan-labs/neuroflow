import { useState } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { translations } from '../i18n/translations'
import { sounds } from '../utils/audio'
import { DEFAULT_MISSION_ID, createInitialMissions } from '../data/missions'
import type { Language, Mission, MicroTask } from '../types'
import { breakdownTask } from '../utils/breakdown'
import type { TaskIntent } from '../utils/breakdown'

interface MagicBreakdownProps {
  lang?: Language
  onImportSteps?: (steps: string[]) => void
}

export function MagicBreakdown({ lang = 'ka', onImportSteps }: MagicBreakdownProps) {
  const t = translations[lang]?.magicBreakdown || translations.ka.magicBreakdown
  const [missions, setMissions] = useLocalStorage<Mission[]>(
    'neuroflow_missions',
    createInitialMissions(lang)
  )
  const [activeMissionId] = useLocalStorage<string>('neuroflow_active_mission', DEFAULT_MISSION_ID)

  const [taskInput, setTaskInput] = useState('')
  const [detectedIntent, setDetectedIntent] = useState<TaskIntent | null>(null)
  const [generatedSteps, setGeneratedSteps] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [justAdded, setJustAdded] = useState(false)

  const handleSlice = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = taskInput.trim()
    if (!trimmed) return

    setIsLoading(true)
    setJustAdded(false)
    try {
      const { steps, intent } = await breakdownTask(trimmed, lang)
      setGeneratedSteps(steps)
      setDetectedIntent(intent)
    } finally {
      setIsLoading(false)
    }
  }
 
  const handleAddToMissions = () => {
    if (generatedSteps.length === 0) return

    if (onImportSteps) {
      onImportSteps(generatedSteps)
    } else if (missions.length > 0) {
      const targetId = missions.some((m) => m.id === activeMissionId)
        ? activeMissionId
        : missions[0].id

      const newTasks: MicroTask[] = generatedSteps.map((stepText, idx) => ({
        id: `magic-${Date.now()}-${idx}`,
        text: stepText,
        completed: false,
      }))

      setMissions((prev) =>
        prev.map((mission) =>
          mission.id === targetId
            ? { ...mission, tasks: [...mission.tasks, ...newTasks] }
            : mission
        )
      )
    }

    sounds.playTaskComplete()
    setJustAdded(true)
  }

  const handleClear = () => {
    setTaskInput('')
    setGeneratedSteps([])
    setDetectedIntent(null)
    setJustAdded(false)
  }

  return (
    <div className="magic-breakdown-card">
      <div className="magic-header">
        <div className="magic-title-row">
          <h3>🪄 {t.title}</h3>
          <span className="badge">{t.badge}</span>
        </div>
        <p className="magic-subtitle">{t.subtitle}</p>
      </div>

      <form onSubmit={handleSlice} className="magic-form">
        <input
          type="text"
          className="task-input magic-input"
          placeholder={t.inputPlaceholder}
          value={taskInput}
          maxLength={500}
          onChange={(e) => setTaskInput(e.target.value)}
        />
        <button
          type="submit"
          className="add-btn magic-slice-btn"
          disabled={!taskInput.trim() || isLoading}
        >
          {isLoading ? (lang === 'ka' ? '⏳ მუშავდება...' : '⏳ Slicing...') : t.sliceBtn}
        </button>
      </form>

      {/* Suggestion Chips */}
      {generatedSteps.length === 0 && (
        <div className="suggestion-chips">
          <span className="chips-label">{lang === 'ka' ? 'მაგალითები:' : 'Examples:'}</span>
          <div className="chips-list">
            {(t.suggestions || []).map((sugg, idx) => (
              <button
                key={idx}
                type="button"
                className="chip-btn"
                onClick={() => setTaskInput(sugg)}
              >
                💡 {sugg}
              </button>
            ))}
          </div>
        </div>
      )}

      {generatedSteps.length > 0 && detectedIntent && (
        <div className="magic-results">
          <div className="magic-results-header">
            <span className="magic-intent-tag">
              {t.detectedLabel} <strong>{t.intents[detectedIntent]}</strong>
            </span>
            <button type="button" className="btn-clear-thoughts" onClick={handleClear}>
              {t.clearBtn}
            </button>
          </div>

          <ol className="magic-steps-list">
            {generatedSteps.map((step, index) => (
              <li key={index} className="magic-step-item">
                <span className="magic-step-num">{index + 1}</span>
                <span className="magic-step-text">{step}</span>
              </li>
            ))}
          </ol>

          <button
            type="button"
            className={`magic-import-btn ${justAdded ? 'added' : ''}`}
            onClick={handleAddToMissions}
            disabled={justAdded}
          >
            {justAdded ? t.addedFeedback : t.addToMissionsBtn}
          </button>
        </div>
      )}
    </div>
  )
}
