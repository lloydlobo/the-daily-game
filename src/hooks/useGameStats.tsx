import { getTodayString } from "@/utils/date"
import { get, update } from "idb-keyval"
import { useEffect, useRef } from "react"

// Stats are written exactly once per day, when the game ends.  Not:[On every
// guess, On hydrate, On render] Only when:[game.isOver === true; And only if:
// stats.lastPlayedDate !== today] This prevents double-counting on refresh.
type Stats = {
  gamesPlayed: number
  gamesWon: number
  currentStreak: number
  maxStreak: number
  lastPlayedDate?: string
}

async function readStats<T>(key: string): Promise<T | null> {
  const tableKey = "game:stats"
  const rows: Record<string, T> = (await get(tableKey)) || {}
  return rows[key] ?? null
}

async function writeStats<T>(key: string, state: T): Promise<void> {
  const tableKey = "game:stats"
  await update(tableKey, (rows: Record<string, T> = {}) => {
    rows[key] = state
    return rows
  })
}

function updateStats(prev: Stats | null, result: { won: boolean; date: string }): Stats {
  const base: Stats = prev ?? { gamesPlayed: 0, gamesWon: 0, currentStreak: 0, maxStreak: 0 }

  // Consecutive dates
  const isYesterday = (prev: string, today: string) => {
    const a = new Date(prev)
    const b = new Date(today)
    a.setDate(a.getDate() + 1)
    return a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10)
  }

  // Consecutive wins
  const consecutive = base.lastPlayedDate && isYesterday(base.lastPlayedDate, result.date)
  const currentStreak = result.won ? (consecutive ? base.currentStreak + 1 : 1) : 0

  return {
    gamesPlayed: (base.gamesPlayed ?? 0) + 1,
    gamesWon: (base.gamesWon ?? 0) + (result.won ? 1 : 0),
    currentStreak,
    maxStreak: Math.max(base.maxStreak ?? 0, currentStreak),
    lastPlayedDate: result.date,
  }
}

export function useGameStats(game: { isOver: boolean; isWon: boolean }, statsKey: string) {
  const recordedRef = useRef(false)
  useEffect(() => {
    if (!game.isOver) {
      recordedRef.current = false
      return
    }

    if (recordedRef.current) return

    recordedRef.current = true
    const today = getTodayString()

    ;(async () => {
      const prev = await readStats<Stats | null>(statsKey)
      if (prev?.lastPlayedDate === today) return
      const next = updateStats(prev, { won: game.isWon, date: today })
      await writeStats<Stats>(statsKey, next)
    })()
  }, [game.isOver /*, game.isWon */])
}
