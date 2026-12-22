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
