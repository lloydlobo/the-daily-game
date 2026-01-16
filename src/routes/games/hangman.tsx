import { cn } from "@/lib/utils"
import { getDailySeed, getTodayString } from "@/utils/date"
import { createFileRoute } from "@tanstack/react-router"
import { get, update } from "idb-keyval"
import { useEffect, useMemo, useReducer, useRef } from "react"

export const Route = createFileRoute("/games/hangman")({
  component: RouteComponent,
})

// ============================================================================
// Types
// ============================================================================

type Difficulty = "easy" | "medium" | "hard"

type HangmanState = {
  guesses: string[]
  remaining: number

  readonly word: string
  readonly maxAttempts: number

  // readonly hint: string
}

// (ephemeral, overwritten)
type PersistedHangmanState = {
  date: string // YYYY-MM-DD
  state: HangmanState
}

// Stats are written exactly once per day, when the game ends.
// Not: On every guess, On hydrate, On render
// Only when: game.isOver === true; And only if: stats.lastPlayedDate !== today
// This prevents double-counting on refresh.
type Stats = {
  gamesPlayed: number
  gamesWon: number
  currentStreak: number
  maxStreak: number
  lastPlayedDate?: string
}

// ============================================================================
// Utilities
// ============================================================================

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

// ============================================================================
// Configuration
// ============================================================================

const data: Record<Difficulty, { hint: string; word: string }[]> = {
  easy: [
    { hint: "fruit", word: "apple" },
    { hint: "fruit", word: "banana" },
  ],
  medium: [{ hint: "outer space", word: "universe" }],
  hard: [{ hint: "oxymoron", word: "restless sleep" }],
}

const difficultyToMaxIncorrectGuesses: Record<Difficulty, number> = {
  easy: 8,
  medium: 6,
  hard: 4,
}

// ============================================================================
// Hook: Pure game logic
// ============================================================================

const normalize = (s: string) => s.toLowerCase()

// State transitions (guess, reset, hydrate) are rule-based and clearer with a reducer.
// Make actions describe events, not data
type HangmanAction =
  | { type: "guess"; letter: string }
  | { type: "reset"; word: string; maxAttempts: number }
  | { type: "hydrate"; state: HangmanState }

function createIntialState(word: string, maxAttempts: number): HangmanState {
  return {
    word: normalize(word),
    maxAttempts,
    guesses: [],
    remaining: maxAttempts,
  }
}

function reducer(state: HangmanState, action: HangmanAction): HangmanState {
  switch (action.type) {
    case "hydrate":
      return action.state
    case "reset":
      return { ...createIntialState(action.word, action.maxAttempts) }
    case "guess":
      if (state.remaining <= 0) return state
      const letter = normalize(action.letter)
      if (state.guesses.includes(letter)) return state
      const isCorrect = state.word.includes(letter) // word already normalized
      return {
        ...state,
        guesses: [...state.guesses, letter],
        remaining: isCorrect ? state.remaining : Math.max(0, state.remaining - 1),
      }
    default:
      throw new Error(`Unhandled action case: ${action}`)
  }
}

const useHangmanGame = (word: string, maxAttempts = 0, initialState?: HangmanState) => {
  const [state, dispatch] = useReducer(reducer, initialState ?? createIntialState(word, maxAttempts))

  // ========== Derived State ==========

  const revealedLetters = useMemo(() => {
    return word
      .split("")
      .map((char) => ({ char, revealed: char === " " || state.guesses.includes(char.toLowerCase()) }))
  }, [word, state.guesses])

  const isWon = revealedLetters.every((x) => x.revealed)
  const isLoss = state.remaining <= 0
  const isOver = isWon || isLoss

  // ========== Public API ==========

  return {
    ...state,
    revealedLetters,
    isWon,
    isLoss,
    isOver,
    guess: (letter: string) => dispatch({ type: "guess", letter }),
    reset: () => dispatch({ type: "reset", word, maxAttempts }),
    hydrate: (state: HangmanState) => dispatch({ type: "hydrate", state }), // Restore the authoritative state snapshot
  }
}

// ============================================================================
// Effects orchestrator
// ============================================================================

function useHangmanPersistence(game: ReturnType<typeof useHangmanGame>, persistenceKey: string): void {
  const hydratedRef = useRef(false)
  // On first mount:
  // - Game initializes with empty state,
  // - Hydration effect runs (async), Persistence effect may run first, overwriting stored state with empty state
  // - This is a classic hydration race.

  // Hydrate once on mount
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      if (!persistenceKey) return
      try {
        const stored = await readPersisted<PersistedHangmanState | undefined>(persistenceKey)
        if (!stored || cancelled) {
          hydratedRef.current = true
          return
        }

        if (stored.date === getTodayString()) {
          game.hydrate(stored.state)
        }
        hydratedRef.current = true
      } catch (err) {
        console.error("Failed to load game state from storage during mount:", err)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [persistenceKey]) // NOTE: Only depend on options?.storageKey, which is stable across renders.

  // Persist on change after hydration
  useEffect(() => {
    ;(async () => {
      if (!persistenceKey || !hydratedRef.current) return
      const state: PersistedHangmanState = {
        date: getTodayString(),
        state: {
          guesses: game.guesses,
          remaining: game.remaining,
          word: game.word,
          maxAttempts: game.maxAttempts,
        },
      }
      try {
        await writePersisted<PersistedHangmanState>(persistenceKey, state)
      } catch (err) {
        console.error("Failed to save to storage:", err)
      }
    })()
  }, [persistenceKey, game.guesses, game.remaining])
}

function useStats(game: { isOver: boolean; isWon: boolean }, statsKey: string) {
  const recordedRef = useRef(false)

  useEffect(() => {
    if (!game.isOver || recordedRef.current) return

    recordedRef.current = true
    ;(async () => {
      const today = getTodayString()
      const prev = await readStats<Stats | null>(statsKey)
      if (prev?.lastPlayedDate === today) return

      const next = updateStats(prev, { won: game.isWon, date: today })
      await writeStats<Stats>(statsKey, next)
    })()
  }, [game.isOver])
}

// ============================================================================
// Component
// ============================================================================

function RouteComponent() {
  const idbKey = `hangman`
  const difficulty: Difficulty = "easy"
  const maxAttempts = difficultyToMaxIncorrectGuesses[difficulty]

  const todaysString = getTodayString()
  const todaysSeed = getDailySeed(todaysString)

  const { word, hint } = useMemo(() => {
    const rows = data[difficulty]
    return rows[todaysSeed % rows.length]
  }, [todaysSeed, difficulty])

  const game = useHangmanGame(word, maxAttempts, undefined)

  useHangmanPersistence(game, idbKey)
  useStats(game, idbKey)

  const letters = useMemo(() => "abcdefghijklmnopqrstuvwxyz".split(""), [])
  return (
    <div className="mt-8 space-y-10">
      {/* Gameplay: Target */}
      <p className="text-center text-4xl uppercase">{hint}</p>

      {/* Gameplay: Guesses */}
      <div className="flex items-center justify-center gap-6">
        {game.revealedLetters.map((item, i) => (
          <div key={i} className={cn("size-10", item.revealed ? "" : "border-primary border-b-5")}>
            {item.revealed ? (
              <span className="size-8 text-center font-mono text-4xl uppercase">{item.char}</span>
            ) : (
              <span></span>
            )}
          </div>
        ))}
      </div>

      {/* Keys */}
      <div
        className={cn(
          "mx-auto w-fit transition-opacity duration-300 select-none",
          game.isOver && "cursor-default opacity-25"
        )}
      >
        <div className="grid max-w-2xl grid-cols-7 gap-3">
          {letters.map((letter) => {
            const guessed = game.guesses.includes(letter)
            const isCorrect = word.toLowerCase().includes(letter)

            return (
              <button
                key={letter}
                onClick={() => game.guess(letter)}
                disabled={guessed || game.isOver}
                className={cn(
                  "size-16 rounded-lg border-2 text-center font-mono text-4xl uppercase transition-all active:scale-95 disabled:cursor-not-allowed disabled:active:scale-100",
                  guessed
                    ? isCorrect
                      ? "border-green-600 bg-green-900/50 text-green-300"
                      : "border-red-600 bg-red-900/50 text-red-300"
                    : "border-slate-600 hover:border-slate-500 hover:bg-slate-600",
                  guessed && "opacity-75"
                )}
              >
                {letter}
              </button>
            )
          })}
        </div>
      </div>

      {/* HUD: LifeBar */}
      <div className="flex items-center justify-center">
        <div className="flex h-16 items-end gap-3">
          {/* Reverse the bars for a better user experience */}
          {Array.from({ length: maxAttempts }, (_, i) => i)
            .reverse()
            .map((index) => {
              const isSpent = index >= game.remaining
              return (
                <div
                  key={index}
                  className={cn(
                    "w-3 rounded-full transition-all duration-300",
                    isSpent ? "bg-muted h-8" : "bg-primary h-12"
                  )}
                />
              )
            })}
        </div>
      </div>

      {/* HUD: Stats */}
      {game.isOver && <p className="text-center text-3xl uppercase">{game.isWon ? "Game Won!" : "Game Lost"}</p>}
    </div>
  )
}
