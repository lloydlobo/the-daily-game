import { readPersisted, writePersisted } from "@/games/persistence/store"
import type { PersistedState } from "@/games/persistence/types"
import { getTodayISOString } from "@/utils/date"
import { useEffect, useRef } from "react"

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
        if (storedData.date === getTodayISOString()) hydrate(storedData.state)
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
    const savedData: PersistedState<T> = { date: getTodayISOString(), state: state }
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
