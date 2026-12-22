import { translations } from '../i18n/translations'
import type { Language, Mission } from '../types'

export const DEFAULT_MISSION_ID = 'today'
export const DEFAULT_STARTER_TASK_ID = 'starter-focus'

const LEGACY_MISSION_IDS = new Set(['mission-01', 'mission-02', 'mission-03'])

export function createInitialMissions(lang: Language = 'ka'): Mission[] {
  const t = translations[lang].missions

  return [
    {
      id: DEFAULT_MISSION_ID,
      title: t.todayTitle,
      description: t.todayDescription,
      category: 'General',
      targetMinutes: 5,
      tasks: [
        {
          id: DEFAULT_STARTER_TASK_ID,
          text: t.friendlyStarterTask,
          completed: false,
        },
      ],
    },
  ]
}

export function isLegacyMissionId(missionId: string): boolean {
  return LEGACY_MISSION_IDS.has(missionId)
}

export function migrateLegacyMissions(
  missions: Mission[],
  lang: Language = 'ka'
): Mission[] {
  const defaultMission = createInitialMissions(lang)[0]
  const preservedMissions = missions.filter((mission) => !LEGACY_MISSION_IDS.has(mission.id))
  const hasDefaultMission = preservedMissions.some((mission) => mission.id === DEFAULT_MISSION_ID)

  return hasDefaultMission ? preservedMissions : [defaultMission, ...preservedMissions]
}
