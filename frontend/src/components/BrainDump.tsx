import { useState, useEffect, useRef } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'
import { translations } from '../i18n/translations'
import type { BrainDumpItem, Language } from '../types'

interface BrainDumpProps {
  lang?: Language
  isOpen: boolean
  onClose: () => void
}

export function BrainDump({ lang = 'ka', isOpen, onClose }: BrainDumpProps) {
  const t = translations[lang]?.brainDump || translations.ka.brainDump
  const [thoughts, setThoughts] = useLocalStorage<BrainDumpItem[]>('neuroflow_brain_dump', [])
  const [inputText, setInputText] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus()
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = inputText.trim()
    if (!trimmed) return

    const newItem: BrainDumpItem = {
      id: `thought-${Date.now()}`,
      text: trimmed,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }

    setThoughts((prev) => [newItem, ...prev])
    setInputText('')
  }

  const handleDelete = (id: string) => {
    setThoughts((prev) => prev.filter((item) => item.id !== id))
  }

  const handleClearAll = () => {
    setThoughts([])
  }

  return (
    <div className="brain-dump-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label={t.title}>
      <aside className="brain-dump-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="brain-dump-header">
          <div>
            <div className="brain-dump-title-row">
              <h3>💭 {t.title}</h3>
              <span className="shortcut-hint">{t.shortcutHint}</span>
            </div>
            <p className="brain-dump-subtitle">
              {t.subtitle}
            </p>
          </div>
          <button
            type="button"
            className="brain-dump-close-btn"
            onClick={onClose}
            aria-label={t.closeAria}
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="brain-dump-form">
          <input
            ref={inputRef}
            type="text"
            className="task-input brain-dump-input"
            placeholder={t.inputPlaceholder}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation()
                onClose()
              }
            }}
          />
          <button type="submit" className="add-btn" disabled={!inputText.trim()}>
            {t.parkBtn}
          </button>
        </form>

        <div className="brain-dump-list-header">
          <span>{t.parkedHeader(thoughts.length)}</span>
          {thoughts.length > 0 && (
            <button type="button" className="btn-clear-thoughts" onClick={handleClearAll}>
              {t.clearAllBtn}
            </button>
          )}
        </div>

        {thoughts.length === 0 ? (
          <div className="brain-dump-empty">
            {t.emptyState}
          </div>
        ) : (
          <ul className="brain-dump-list">
            {thoughts.map((item) => (
              <li key={item.id} className="brain-dump-item">
                <div className="brain-dump-item-content">
                  <span className="brain-dump-text">{item.text}</span>
                  <span className="brain-dump-time">{item.createdAt}</span>
                </div>
                <button
                  type="button"
                  className="brain-dump-delete-btn"
                  onClick={() => handleDelete(item.id)}
                  title={t.removeTooltip}
                  aria-label={t.removeTooltip}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  )
}
