import { translations } from '../i18n/translations'
import type { Language } from '../types'

interface DailyProgressProps {
  lang?: Language
  focusMinutes: number
  completedSteps: number
  streak: number
}

export function DailyProgress({
  lang = 'ka',
  focusMinutes,
  completedSteps,
  streak,
}: DailyProgressProps) {
  const t = translations[lang]?.progress || translations.ka.progress

  return (
    <details className="daily-progress-card" aria-label={t.title}>
      <summary className="daily-progress-header">
        <h2>{t.title}</h2>
        <span className="daily-streak">{t.streak(streak)}</span>
      </summary>
      <div className="daily-progress-stats" aria-live="polite">
        <span>{t.focusToday(focusMinutes)}</span>
        <span>{t.stepsToday(completedSteps)}</span>
      </div>
    </details>
  )
}
