import { cn } from "@/lib/utils"
import { getDailySeed, getTodayString } from "@/utils/date"
import { createFileRoute } from "@tanstack/react-router"
import { get, set } from "idb-keyval"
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

type PersistedHangmanState = {
  date: string // YYYY-MM-DD
  state: HangmanState
}

export interface StorageAdapter<T> {
  read: () => Promise<T | undefined>
  write: (value: T) => Promise<void>
}

// ============================================================================
// Storage Adapters
// ============================================================================

export function idbKeyvalAdapter<T>(key: string): StorageAdapter<T> {
  return {
    read: async () => await get<T>(key),
    write: async (value) => await set(key, value),
  }
}

export function localStorageAdapter<T>(key: string): StorageAdapter<T> {
  return {
    read: async () => {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as T) : undefined
    },
    write: async (value) => localStorage.setItem(key, JSON.stringify(value)),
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
      const _exhaustiveCheck: never = action
      return state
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

function useHangmanOrchestrator(
  game: ReturnType<typeof useHangmanGame>,
  options?: {
    storageKey?: string /* onAction?:(action:HangmanAction)=>void // multiplayer hook */
    storageAdapter?: StorageAdapter<PersistedHangmanState>
  }
): void {
  // On first mount:
  // - Game initializes with empty state
  // - Hydration effect runs (async)
  // - Persistence effect may run first, overwriting stored state with empty state
  // - This is a classic hydration race.
  const hydratedRef = useRef(false)

  // Hydrate once on mount
  useEffect(() => {
    if (!options?.storageKey || !options?.storageAdapter) return
    let cancelled = false
    ;(async () => {
      try {
        const stored = await options?.storageAdapter?.read()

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
  }, [options?.storageKey]) // NOTE: Only depend on options?.storageKey, which is stable across renders.

  // Persist on change after hydration
  useEffect(() => {
    if (!options?.storageKey || !options?.storageAdapter || !hydratedRef.current) return
    ;(async () => {
      try {
        const state: PersistedHangmanState = {
          date: getTodayString(),
          state: {
            guesses: game.guesses,
            remaining: game.remaining,
            word: game.word,
            maxAttempts: game.maxAttempts,
          },
        }
        await options?.storageAdapter?.write(state)
      } catch (err) {
        console.error("Failed to save to storage:", err)
      }
    })()
  }, [options?.storageKey, game.guesses, game.remaining])
}

// ============================================================================
// Component
// ============================================================================

function RouteComponent() {
  const difficulty: Difficulty = "medium"
  const maxAttempts = difficultyToMaxIncorrectGuesses[difficulty]

  const todaysString = getTodayString()
  const todaysSeed = getDailySeed(todaysString)

  const letters = useMemo(() => "abcdefghijklmnopqrstuvwxyz".split(""), [])

  const { word, hint } = useMemo(() => {
    const rows = data[difficulty]
    return rows[todaysSeed % rows.length]
  }, [todaysSeed, difficulty])

  const game = useHangmanGame(word, maxAttempts, undefined)

  const storageKey = `hangman:${difficulty}`
  useHangmanOrchestrator(game, {
    storageKey,
    storageAdapter: idbKeyvalAdapter<PersistedHangmanState>(storageKey),
  })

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
