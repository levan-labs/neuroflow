import { useState, useEffect, useCallback } from 'react'

const LOCAL_STORAGE_SYNC_EVENT = 'neuroflow-local-storage-sync'

export function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T | ((val: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key)
      if (item !== null) {
        return JSON.parse(item)
      }
      window.localStorage.setItem(key, JSON.stringify(initialValue))
      return initialValue
    } catch (error) {
      console.warn(`Error reading localStorage key "${key}":`, error)
      return initialValue
    }
  })

  const setValue = useCallback(
    (value: T | ((val: T) => T)) => {
      setStoredValue((prev) => {
        const nextValue = value instanceof Function ? value(prev) : value
        try {
          window.localStorage.setItem(key, JSON.stringify(nextValue))
          window.dispatchEvent(
            new CustomEvent(LOCAL_STORAGE_SYNC_EVENT, {
              detail: { key, newValue: nextValue },
            })
          )
        } catch (error) {
          console.warn(`Error writing to localStorage key "${key}":`, error)
        }
        return nextValue
      })
    },
    [key]
  )

  useEffect(() => {
    const handleSync = (event: Event) => {
      const customEvent = event as CustomEvent<{ key: string; newValue: T }>
      if (customEvent.detail?.key === key) {
        setStoredValue(customEvent.detail.newValue)
      }
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key === key && event.newValue !== null) {
        try {
          setStoredValue(JSON.parse(event.newValue))
        } catch {
          // ignore parse errors
        }
      }
    }

    window.addEventListener(LOCAL_STORAGE_SYNC_EVENT, handleSync)
    window.addEventListener('storage', handleStorage)
    return () => {
      window.removeEventListener(LOCAL_STORAGE_SYNC_EVENT, handleSync)
      window.removeEventListener('storage', handleStorage)
    }
  }, [key])

  return [storedValue, setValue]
}
