import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocalStorage } from './useLocalStorage'

export interface DailyProgressEntry {
  focusMinutes: number
  completedSteps: number
  focusSessions: number
}

type DailyProgressHistory = Record<string, DailyProgressEntry>

const EMPTY_PROGRESS: DailyProgressEntry = {
  focusMinutes: 0,
  completedSteps: 0,
  focusSessions: 0,
}

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getPreviousDateKey(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number)
  // Noon avoids daylight-saving transitions moving the calendar date.
  const date = new Date(year, month - 1, day, 12)
  date.setDate(date.getDate() - 1)
  return getLocalDateKey(date)
}

function calculateStreak(history: DailyProgressHistory, todayKey: string): number {
  let dateKey = history[todayKey]?.focusSessions > 0
    ? todayKey
    : getPreviousDateKey(todayKey)
  let streak = 0

  while (history[dateKey]?.focusSessions > 0) {
    streak += 1
    dateKey = getPreviousDateKey(dateKey)
  }

  return streak
}

export function useDailyProgress() {
  const [todayKey, setTodayKey] = useState(() => getLocalDateKey())
  const [history, setHistory] = useLocalStorage<DailyProgressHistory>(
    'neuroflow_daily_progress',
    {}
  )

  useEffect(() => {
    const refreshDate = () => setTodayKey(getLocalDateKey())
    const interval = window.setInterval(refreshDate, 60_000)

    window.addEventListener('focus', refreshDate)
    document.addEventListener('visibilitychange', refreshDate)

    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', refreshDate)
      document.removeEventListener('visibilitychange', refreshDate)
    }
  }, [])

  const updateToday = useCallback(
    (update: (current: DailyProgressEntry) => DailyProgressEntry) => {
      setHistory((previous) => {
        const current = previous[todayKey] || EMPTY_PROGRESS
        return { ...previous, [todayKey]: update(current) }
      })
    },
    [setHistory, todayKey]
  )

  const recordFocusSession = useCallback(
    (minutes: number) => {
      if (minutes <= 0) return

      updateToday((current) => ({
        focusMinutes: current.focusMinutes + minutes,
        completedSteps: current.completedSteps,
        focusSessions: current.focusSessions + 1,
      }))
    },
    [updateToday]
  )

  const recordStepCompletion = useCallback(
    (completed: boolean) => {
      updateToday((current) => ({
        ...current,
        completedSteps: Math.max(0, current.completedSteps + (completed ? 1 : -1)),
      }))
    },
    [updateToday]
  )

  const todayProgress = history[todayKey] || EMPTY_PROGRESS
  const streak = useMemo(() => calculateStreak(history, todayKey), [history, todayKey])

  return {
    todayProgress,
    streak,
    recordFocusSession,
    recordStepCompletion,
  }
}
