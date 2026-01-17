import { getTodayString } from "@/utils/date"
import { get, update } from "idb-keyval"
import { useEffect, useRef } from "react"

// (ephemeral, overwritten)
type PersistedState<T> = {
  date: string
  state: T
}

async function readPersisted<T>(key: string): Promise<T | null> {
  const tableKey = "game:persistence"
  const rows: Record<string, T> = (await get(tableKey)) || {}
  return rows[key] ?? null
}

async function writePersisted<T>(key: string, state: T): Promise<void> {
  const tableKey = "game:persistence"
  await update(tableKey, (rows: Record<string, T> = {}) => {
    rows[key] = state
    return rows
  })
}

export function useGamePersistence<T>(state: T, hydrate: (state: T) => void, persistenceKey: string): void {
  const hydratedRef = useRef(false)

  // 1. Hydrate once on mount
  useEffect(() => {
    let cancelled = false
    const load = async () => {
      if (!persistenceKey) {
        hydratedRef.current = true
        return
      }
      try {
        const storedData = await readPersisted<PersistedState<T> | undefined>(persistenceKey)
        if (!storedData || cancelled) {
          hydratedRef.current = true
          return
        }
        if (storedData.date === getTodayString()) hydrate(storedData.state)
        hydratedRef.current = true
      } catch (err) {
        console.error("On mount: failed to load persistence")
        hydratedRef.current = true
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [persistenceKey]) // Hydrate only when the key changes (usually once)

  // 2. Persist on every state change after hydration
  useEffect(() => {
    if (!persistenceKey || !hydratedRef.current) return
    const savedData: PersistedState<T> = { date: getTodayString(), state: state }
    const save = async () => {
      try {
        await writePersisted<PersistedState<T>>(persistenceKey, savedData)
      } catch (err) {
        console.error(`On change: failed to save persistence for ${persistenceKey}`, err)
      }
    }
    save()
  }, [persistenceKey, state])
}
