import { useCallback, useMemo } from 'react'
import { useLocalStorage } from './useLocalStorage'
import { DEFAULT_TRACK_ID, getTrack } from '../data/dockerQuests'
import type { LearningProgress, Quest } from '../types'

const STORAGE_KEY = 'neuroflow_learning'
const XP_PER_LEVEL = 100

function createInitialProgress(): LearningProgress {
  return {
    trackId: DEFAULT_TRACK_ID,
    completedQuestIds: [],
    xp: 0,
    aim: '',
    dailyMinutes: 10,
  }
}

/** Level is derived from XP so the two can never disagree. */
export function levelFromXp(xp: number): number {
  return Math.floor(Math.max(0, xp) / XP_PER_LEVEL) + 1
}

/** XP still needed to reach the next level. */
export function xpToNextLevel(xp: number): number {
  return XP_PER_LEVEL - (Math.max(0, xp) % XP_PER_LEVEL)
}

/** Progress inside the current level, as a 0-100 percentage. */
export function levelProgressPercent(xp: number): number {
  return (Math.max(0, xp) % XP_PER_LEVEL)
}

export function useLearningProgress() {
  const [progress, setProgress] = useLocalStorage<LearningProgress>(
    STORAGE_KEY,
    createInitialProgress()
  )

  const track = useMemo(() => getTrack(progress.trackId), [progress.trackId])

  /** Quests in order, with the completed flag resolved from stored ids. */
  const quests = useMemo(
    () =>
      track.quests.map((quest) => ({
        quest,
        completed: progress.completedQuestIds.includes(quest.id),
      })),
    [track, progress.completedQuestIds]
  )

  const currentQuest: Quest | undefined = useMemo(
    () => quests.find((entry) => !entry.completed)?.quest,
    [quests]
  )

  const completedCount = progress.completedQuestIds.length
  const totalCount = track.quests.length

  const completeQuest = useCallback(
    (questId: string) => {
      const quest = track.quests.find((item) => item.id === questId)
      if (!quest) return

      setProgress((previous) => {
        // Completing the same quest twice must not award XP twice.
        if (previous.completedQuestIds.includes(questId)) return previous

        return {
          ...previous,
          completedQuestIds: [...previous.completedQuestIds, questId],
          xp: previous.xp + quest.xp,
        }
      })
    },
    [setProgress, track]
  )

  const resetTrack = useCallback(() => {
    setProgress((previous) => ({
      ...previous,
      completedQuestIds: [],
      xp: 0,
    }))
  }, [setProgress])

  const setAim = useCallback(
    (aim: string) => setProgress((previous) => ({ ...previous, aim })),
    [setProgress]
  )

  const setDailyMinutes = useCallback(
    (dailyMinutes: number) => setProgress((previous) => ({ ...previous, dailyMinutes })),
    [setProgress]
  )

  return {
    track,
    quests,
    progress,
    currentQuest,
    completedCount,
    totalCount,
    level: levelFromXp(progress.xp),
    xpToNext: xpToNextLevel(progress.xp),
    levelPercent: levelProgressPercent(progress.xp),
    completeQuest,
    resetTrack,
    setAim,
    setDailyMinutes,
  }
}
