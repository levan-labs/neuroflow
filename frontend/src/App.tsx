import { useState, useEffect } from 'react'
import './App.css'
import { FocusTimer } from './components/FocusTimer'
import { MicroMissions } from './components/MicroMissions'
import { DailyProgress } from './components/DailyProgress'
import {
  DEFAULT_MISSION_ID,
  DEFAULT_STARTER_TASK_ID,
  createInitialMissions,
  isLegacyMissionId,
  migrateLegacyMissions,
} from './data/missions'
import { BrainDump } from './components/BrainDump'
import { MagicBreakdown } from './components/MagicBreakdown'
import { LearnPath } from './components/LearnPath'
import { useLocalStorage } from './hooks/useLocalStorage'
import { useDailyProgress } from './hooks/useDailyProgress'
import { translations } from './i18n/translations'
import type { AppMode, Language, Mission } from './types'

function App() {
  const [lang, setLang] = useLocalStorage<Language>('neuroflow_lang', 'ka')
  const [mode, setMode] = useLocalStorage<AppMode>('neuroflow_mode', 'focus')
  const [missions, setMissions] = useLocalStorage<Mission[]>(
    'neuroflow_missions',
    createInitialMissions(lang)
  )
  const [activeMissionId, setActiveMissionId] = useLocalStorage<string>(
    'neuroflow_active_mission',
    DEFAULT_MISSION_ID
  )
  const [ultraFocus, setUltraFocus] = useState<boolean>(false)
  const [isBrainDumpOpen, setIsBrainDumpOpen] = useState<boolean>(false)
  const { todayProgress, streak, recordFocusSession, recordStepCompletion } = useDailyProgress()

  const t = translations[lang] || translations.ka
  const activeMission = missions.find((mission) => mission.id === activeMissionId) || missions[0]
  const activeTaskObject = activeMission?.tasks.find((task) => !task.completed)
  const activeTask = activeTaskObject
    ? (activeTaskObject.id === DEFAULT_STARTER_TASK_ID
        ? t.missions.friendlyStarterTask
        : activeTaskObject.text)
    : activeMission?.title || ''

  const toggleLanguage = () => {
    setLang((prev) => (prev === 'ka' ? 'en' : 'ka'))
  }

  // Replace legacy hardcoded demo missions while preserving user-created missions.
  useEffect(() => {
    if (!missions.some((mission) => isLegacyMissionId(mission.id))) return

    setMissions((prev) => migrateLegacyMissions(prev, lang))
    if (isLegacyMissionId(activeMissionId)) {
      setActiveMissionId(DEFAULT_MISSION_ID)
    }
  }, [missions, activeMissionId, lang, setMissions, setActiveMissionId])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isBrainDumpOpen) {
        setIsBrainDumpOpen(false)
        return
      }

      const activeTag = document.activeElement?.tagName.toLowerCase()
      if (activeTag === 'input' || activeTag === 'textarea') return
      if (e.ctrlKey || e.metaKey || e.altKey) return

      if (e.key === 'b' || e.key === 'B') {
        e.preventDefault()
        setIsBrainDumpOpen((prev) => !prev)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isBrainDumpOpen])

  return (
    <div className={`app-shell ${ultraFocus ? 'ultra-focus-active' : ''}`}>
      {/* Top Bar */}
      <header className="app-header">
        <div className="brand-group">
          <div className="brand-logo">🧠</div>
          <div>
            <h1 className="brand-title">NeuroFlow</h1>
            <p className="tagline">{t.header.tagline}</p>
          </div>
        </div>

        <div className="header-actions">
          <div className="mode-switch" role="group" aria-label={t.learn.modeSwitchLabel}>
            <button
              type="button"
              className={`mode-switch-btn ${mode === 'focus' ? 'active' : ''}`}
              onClick={() => setMode('focus')}
              aria-pressed={mode === 'focus'}
            >
              {t.learn.modeFocus}
            </button>
            <button
              type="button"
              className={`mode-switch-btn ${mode === 'learn' ? 'active' : ''}`}
              onClick={() => setMode('learn')}
              aria-pressed={mode === 'learn'}
            >
              {t.learn.modeLearn}
            </button>
          </div>
          <button
            type="button"
            className="lang-toggle-btn"
            onClick={toggleLanguage}
            title={t.header.langToggleTooltip}
            aria-label={t.header.langToggleTooltip}
          >
            <span className={`lang-option ${lang === 'ka' ? 'active' : ''}`}>🇬🇪 KA</span>
            <span className="lang-divider">/</span>
            <span className={`lang-option ${lang === 'en' ? 'active' : ''}`}>🇬🇧 EN</span>
          </button>
          <button
            type="button"
            className={`focus-toggle-btn ${isBrainDumpOpen ? 'active' : ''}`}
            onClick={() => setIsBrainDumpOpen((prev) => !prev)}
            title={t.header.brainDumpTooltip}
          >
            💭 {t.header.brainDumpBtn} <span className="btn-key-hint">[B]</span>
          </button>
          <button
            type="button"
            className={`focus-toggle-btn ${ultraFocus ? 'active' : ''}`}
            onClick={() => setUltraFocus(!ultraFocus)}
            title={t.header.ultraFocusTooltip}
          >
            {ultraFocus ? `👁️ ${t.header.ultraFocusExit}` : `⚡ ${t.header.ultraFocusEnter}`}
          </button>
        </div>
      </header>

      {/* Reading order: what to do (input + map) first, then the timer, then the details */}
      <main className="dashboard-grid">
        <section className="dashboard-column missions-column">
          {mode === 'focus' ? (
            <>
              <MagicBreakdown lang={lang} />
              <MicroMissions
                lang={lang}
                missions={missions}
                activeMissionId={activeMissionId}
                setMissions={setMissions}
                setActiveMissionId={setActiveMissionId}
                onTaskCompletionChange={recordStepCompletion}
              />
            </>
          ) : (
            <LearnPath lang={lang} onQuestComplete={recordFocusSession} />
          )}
        </section>

        <section className="dashboard-column timer-column">
          {mode === 'focus' && (
            <FocusTimer
              lang={lang}
              activeTask={activeTask}
              onSessionFinish={recordFocusSession}
            />
          )}
          <DailyProgress
            lang={lang}
            focusMinutes={todayProgress.focusMinutes}
            completedSteps={todayProgress.completedSteps}
            streak={streak}
          />
        </section>
      </main>

      <BrainDump
        lang={lang}
        isOpen={isBrainDumpOpen}
        onClose={() => setIsBrainDumpOpen(false)}
      />

      <footer className="app-footer">
        <span>{t.footer.text}</span>
      </footer>
    </div>
  )
}

export default App
