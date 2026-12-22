import { useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import type { Mission, MicroTask, Language } from '../types'
import { DEFAULT_MISSION_ID, DEFAULT_STARTER_TASK_ID } from '../data/missions'
import { sounds } from '../utils/audio'
import { breakdownTask } from '../utils/breakdown'
import { translations } from '../i18n/translations'
import { StepMap } from './StepMap'

interface MicroMissionsProps {
  lang?: Language
  missions: Mission[]
  activeMissionId: string
  setMissions: Dispatch<SetStateAction<Mission[]>>
  setActiveMissionId: Dispatch<SetStateAction<string>>
  onTaskCompletionChange?: (completed: boolean) => void
}

export function MicroMissions({
  lang = 'ka',
  missions,
  activeMissionId,
  setMissions,
  setActiveMissionId,
  onTaskCompletionChange,
}: MicroMissionsProps) {
  const t = translations[lang]?.missions || translations.ka.missions
  const [newTaskText, setNewTaskText] = useState('')
  const [isSplitting, setIsSplitting] = useState(false)

  const activeMission = missions.find((m) => m.id === activeMissionId) || missions[0]

  const isDefaultMission = activeMission.id === DEFAULT_MISSION_ID
  const isSingleDefaultMission = missions.length === 1 && isDefaultMission
  const activeMissionTitle = isDefaultMission ? t.todayTitle : activeMission.title
  const activeMissionDescription = isDefaultMission ? t.todayDescription : activeMission.description

  const getTaskText = (task: MicroTask) =>
    task.id === DEFAULT_STARTER_TASK_ID ? t.friendlyStarterTask : task.text

  const totalTasks = activeMission.tasks.length
  const completedTasks = activeMission.tasks.filter((t) => t.completed).length
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

  const toggleTask = (taskId: string) => {
    const task = activeMission.tasks.find((item) => item.id === taskId)
    if (!task) return

    const nextState = !task.completed
    if (nextState) sounds.playTaskComplete()
    onTaskCompletionChange?.(nextState)

    setMissions((prev) =>
      prev.map((mission) => {
        if (mission.id !== activeMission.id) return mission
        const updatedTasks = mission.tasks.map((item) =>
          item.id === taskId ? { ...item, completed: nextState } : item
        )
        return { ...mission, tasks: updatedTasks }
      })
    )
  }

  const deleteTask = (taskId: string) => {
    setMissions((prev) =>
      prev.map((mission) => {
        if (mission.id !== activeMission.id) return mission
        return {
          ...mission,
          tasks: mission.tasks.filter((task) => task.id !== taskId),
        }
      })
    )
  }

  const splitTask = async (taskId: string) => {
    const task = activeMission.tasks.find((item) => item.id === taskId)
    if (!task || isSplitting) return

    const missionId = activeMission.id
    setIsSplitting(true)
    try {
      const { steps } = await breakdownTask(getTaskText(task), lang)
      const smallerTasks: MicroTask[] = steps.map((text, idx) => ({
        id: `split-${Date.now()}-${idx}`,
        text,
        completed: false,
      }))

      setMissions((prev) =>
        prev.map((mission) => {
          if (mission.id !== missionId) return mission
          return {
            ...mission,
            tasks: mission.tasks.flatMap((item) => (item.id === taskId ? smallerTasks : [item])),
          }
        })
      )
    } finally {
      setIsSplitting(false)
    }
  }

  const clearCompletedTasks = () => {
    if (completedTasks === 0) return

    setMissions((prev) =>
      prev.map((mission) => {
        if (mission.id !== activeMission.id) return mission
        return {
          ...mission,
          tasks: mission.tasks.filter((task) => !task.completed),
        }
      })
    )
  }

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTaskText.trim()) return

    const newTask: MicroTask = {
      id: `custom-${Date.now()}`,
      text: newTaskText.trim(),
      completed: false,
    }

    setMissions((prev) =>
      prev.map((mission) => {
        if (mission.id === activeMission.id) {
          return { ...mission, tasks: [...mission.tasks, newTask] }
        }
        return mission
      })
    )
    setNewTaskText('')
  }

  const createCustomMission = () => {
    const title = prompt(t.newMissionPrompt)
    if (!title || !title.trim()) return

    const newMission: Mission = {
      id: `mission-${Date.now()}`,
      title: title.trim(),
      description: t.customMissionDesc,
      category: 'General',
      targetMinutes: 15,
      tasks: [],
    }

    setMissions((prev) => [newMission, ...prev])
    setActiveMissionId(newMission.id)
  }

  return (
    <div className="missions-card">
      <div className="missions-header">
        <div className="header-title-row">
          <h3>🎯 {isSingleDefaultMission ? t.todayTitle : t.title}</h3>
          <button type="button" className="btn-tiny" onClick={createCustomMission}>
            {t.newMissionBtn}
          </button>
        </div>

        {/* Mission Selector Tabs */}
        {missions.length > 1 && (
          <div className="mission-tabs">
            {missions.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`tab-btn ${m.id === activeMission.id ? 'active' : ''}`}
                onClick={() => setActiveMissionId(m.id)}
              >
                {m.title.split(':')[0]}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="active-mission-detail">
        {!isSingleDefaultMission && (
          <>
            <h4>{activeMissionTitle}</h4>
            <p className="mission-desc">{activeMissionDescription}</p>
          </>
        )}

        <StepMap
          lang={lang}
          tasks={activeMission.tasks}
          getTaskText={getTaskText}
          onDone={toggleTask}
          onSplit={splitTask}
          isSplitting={isSplitting}
        />

        <details className="all-steps">
            <summary>{t.allSteps(totalTasks)}</summary>

          {/* Visual Progress Bar */}
          <div className="progress-bar-container">
            <div className="progress-bar-labels">
              <span>{t.progressLabel}: {progressPercent}%</span>
              <span>
                {t.stepsCompleted(completedTasks, totalTasks)}
              </span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {completedTasks > 0 && (
              <button
                type="button"
                className="btn-tiny clear-completed-btn"
                onClick={clearCompletedTasks}
              >
                🧹 {t.clearCompletedBtn}
              </button>
            )}
          </div>

          {/* Task Checklist */}
          <ul className="task-list">
            {activeMission.tasks.map((task) => (
              <li
                key={task.id}
                className={`task-item ${task.completed ? 'completed' : ''}`}
                onClick={() => toggleTask(task.id)}
              >
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={() => {}} // handled by li onClick
                  className="task-checkbox"
                />
                <span className="task-text">{getTaskText(task)}</span>
                <button
                  type="button"
                  className="task-delete-btn"
                  aria-label={t.deleteTask}
                  title={t.deleteTask}
                  onClick={(e) => {
                    e.stopPropagation()
                    deleteTask(task.id)
                  }}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>

          {/* Quick Add Step */}
          <form onSubmit={handleAddTask} className="add-task-form">
            <input
              type="text"
              placeholder={t.addStepPlaceholder}
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              className="task-input"
            />
            <button type="submit" className="add-btn" disabled={!newTaskText.trim()}>
              {t.addStepBtn}
            </button>
          </form>
        </details>
      </div>
    </div>
  )
}
