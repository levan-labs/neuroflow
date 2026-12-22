import { useState, useEffect, useCallback, useRef } from 'react'
import { sounds } from '../utils/audio'
import { translations } from '../i18n/translations'
import { FloatingTimer } from './FloatingTimer'
import type { TimerPreset, Language } from '../types'

interface FocusTimerProps {
  lang?: Language
  activeTask?: string
  onSessionFinish?: (minutes: number) => void
}

export function FocusTimer({ lang = 'ka', activeTask = '', onSessionFinish }: FocusTimerProps) {
  const t = translations[lang]?.timer || translations.ka.timer
  const [selectedMinutes, setSelectedMinutes] = useState<TimerPreset>(15)
  const [timeLeft, setTimeLeft] = useState<number>(15 * 60)
  const [isActive, setIsActive] = useState<boolean>(false)
  const endTimeRef = useRef<number | null>(null)

  const totalSeconds = selectedMinutes * 60
  const progressPercent = Math.max(0, Math.min(100, ((totalSeconds - timeLeft) / totalSeconds) * 100))

  useEffect(() => {
    if (!isActive) return

    const updateTimeLeft = () => {
      const endTime = endTimeRef.current
      if (endTime === null) return

      const secondsLeft = Math.max(0, Math.ceil((endTime - Date.now()) / 1000))
      setTimeLeft(secondsLeft)

      if (secondsLeft === 0) {
        endTimeRef.current = null
        setIsActive(false)
        sounds.playSessionComplete()
        onSessionFinish?.(selectedMinutes)
      }
    }

    updateTimeLeft()
    const interval = window.setInterval(updateTimeLeft, 250)
    return () => window.clearInterval(interval)
  }, [isActive, onSessionFinish, selectedMinutes])

  const toggleTimer = useCallback(() => {
    if (isActive) {
      endTimeRef.current = null
      setIsActive(false)
      return
    }

    if (timeLeft <= 0) return
    endTimeRef.current = Date.now() + timeLeft * 1000
    setIsActive(true)
  }, [isActive, timeLeft])

  // Global Spacebar shortcut to Start/Pause
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeElement = document.activeElement
      const activeTag = activeElement?.tagName.toLowerCase()
      if (
        activeTag === 'input' ||
        activeTag === 'textarea' ||
        activeTag === 'button' ||
        activeTag === 'select' ||
        activeElement?.matches('[contenteditable="true"]')
      ) return
      if (e.ctrlKey || e.metaKey || e.altKey) return

      if (e.code === 'Space') {
        e.preventDefault()
        toggleTimer()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [toggleTimer])

  const setPreset = (mins: TimerPreset) => {
    endTimeRef.current = null
    setIsActive(false)
    setSelectedMinutes(mins)
    setTimeLeft(mins * 60)
  }

  const handleReset = () => {
    endTimeRef.current = null
    setIsActive(false)
    setTimeLeft(selectedMinutes * 60)
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  // SVG Circle calculations
  const radius = 90
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference

  return (
    <div className={`timer-card ${isActive ? 'timer-running' : ''}`}>
      <div className="timer-header">
        <span className="badge">⏱️ {t.title}</span>
        <span className="shortcut-hint">{t.shortcutHint}</span>
      </div>

      <p className="timer-current-step" title={activeTask || t.noActiveTask}>
        📍 {activeTask || t.noActiveTask}
      </p>

      <div className="timer-visual-wrapper">
        <svg className="progress-ring" width="220" height="220">
          <circle
            className="progress-ring-bg"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth="10"
            fill="transparent"
            r={radius}
            cx="110"
            cy="110"
          />
          <circle
            className="progress-ring-bar"
            stroke={isActive ? '#818cf8' : '#6366f1'}
            strokeWidth="10"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
            r={radius}
            cx="110"
            cy="110"
          />
        </svg>

        <div className="timer-center-content">
          <div className="timer-time">{formatTime(timeLeft)}</div>
          <div className="timer-status">
            {isActive ? t.statusRunning : timeLeft === 0 ? t.statusCompleted : t.statusReady}
          </div>
        </div>
      </div>

      {/* Preset Pickers */}
      <div className="preset-group">
        <button
          type="button"
          className={`preset-btn ${selectedMinutes === 5 ? 'active' : ''}`}
          onClick={() => setPreset(5)}
        >
          {t.preset5Label} <span className="subtext">{t.preset5Sub}</span>
        </button>
        <button
          type="button"
          className={`preset-btn ${selectedMinutes === 15 ? 'active' : ''}`}
          onClick={() => setPreset(15)}
        >
          {t.preset15Label} <span className="subtext">{t.preset15Sub}</span>
        </button>
        <button
          type="button"
          className={`preset-btn ${selectedMinutes === 25 ? 'active' : ''}`}
          onClick={() => setPreset(25)}
        >
          {t.preset25Label} <span className="subtext">{t.preset25Sub}</span>
        </button>
      </div>

      {/* Controls */}
      <div className="control-group">
        <button
          type="button"
          className={`action-btn main-action ${isActive ? 'pause-btn' : 'play-btn'}`}
          onClick={toggleTimer}
          disabled={timeLeft === 0}
        >
          {isActive ? `⏸ ${t.pause}` : `▶ ${t.start}`}
        </button>
        <button
          type="button"
          className="action-btn secondary-btn"
          onClick={handleReset}
        >
          ↺ {t.reset}
        </button>
      </div>

      <FloatingTimer
        lang={lang}
        time={formatTime(timeLeft)}
        activeTask={activeTask}
        isActive={isActive}
        disabled={timeLeft === 0}
        onToggle={toggleTimer}
      />
    </div>
  )
}
