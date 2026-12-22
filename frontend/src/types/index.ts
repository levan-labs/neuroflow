export interface MicroTask {
  id: string
  text: string
  completed: boolean
}

export interface Mission {
  id: string
  title: string
  description: string
  category: 'DevOps' | 'Linux' | 'Security' | 'General'
  targetMinutes: number
  tasks: MicroTask[]
}

export type TimerPreset = 5 | 15 | 25

export type Language = 'ka' | 'en'

export interface BrainDumpItem {
  id: string
  text: string
  createdAt: string
}

/** A single learning quest: small enough to finish in one sitting. */
export interface Quest {
  id: string
  title: Record<Language, string>
  minutes: number
  xp: number
}

/** A topic made of ordered quests. The engine never needs to know the topic itself. */
export interface LearningTrack {
  id: string
  name: string
  aim: Record<Language, string>
  quests: Quest[]
}

/** What the user has done so far. Level is derived from xp, never stored. */
export interface LearningProgress {
  trackId: string
  completedQuestIds: string[]
  xp: number
  aim: string
  dailyMinutes: number
}

export type AppMode = 'focus' | 'learn'
