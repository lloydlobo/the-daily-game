import { cn } from "@/lib/utils"
import { getDailySeed, getTodayString } from "@/utils/date"
import { createFileRoute } from "@tanstack/react-router"
import { useCallback, useEffect, useMemo, useState } from "react"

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

const useHangmanGame = (word: string, maxAttempts = 0) => {
  const [state, setState] = useState<HangmanState>({ guesses: [], remaining: maxAttempts })

  const guess = useCallback(
    (letter: string) => {
      setState((prev) => {
        if (prev.guesses.includes(letter)) return prev
        const isCorrect = word.toLowerCase().includes(letter.toLowerCase())
        return {
          guesses: [...prev.guesses, letter],
          remaining: isCorrect ? prev.remaining : prev.remaining - 1,
        } as HangmanState
      })
    },
    [word]
  )

  const hydrate = useCallback((persisted: HangmanState) => {
    setState(persisted)
  }, [])

  const reset = useCallback(() => {
    setState({ guesses: [], remaining: maxAttempts })
  }, [maxAttempts])

  const revealedLetters = useMemo(() => {
    return word
      .split("")
      .map((char) => ({ char, revealed: char === " " || state.guesses.includes(char.toLowerCase()) }))
  }, [word, state.guesses])

  const isWon = revealedLetters.every((x) => x.revealed)
  const isLoss = state.remaining <= 0
  const isOver = isWon || isLoss

  return { ...state, revealedLetters, isWon, isLoss, isOver, guess, reset, hydrate }
}

// ============================================================================
// Hook: Daily persistence
// ============================================================================

function useDailyPersistence<T>(key: string, initial: T) {
  const storageKey = `${key}-${getDailySeed(getTodayString())}`

  const [value, setValue] = useState<T>(() => {
    try {
      const stored = localStorage.getItem(storageKey)
      return stored ? JSON.parse(stored) : initial
    } catch (err) {
      console.error(err)
      return initial
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(value))
    } catch (err) {
      console.error("Failed to persist state:", err)
    }
  }, [storageKey, value])
  return [value, setValue] as const
}

// ============================================================================
// Hook: Adapter (game + persistence)
// ============================================================================

function useDailyGamePersistenceAdapter(word: string, maxAttempts: number, difficulty: Difficulty) {
  const game = useHangmanGame(word, maxAttempts)

  const [persisted, setPersisted] = useDailyPersistence(`hangman-${difficulty}`, {
    guesses: [] as string[],
    remaining: maxAttempts,
  } as HangmanState)

  // NOTE: hydration for now avoids this error: Maximum update depth exceeded. This can happen when a component calls setState inside useEffect, but useEffect either doesn't have a dependency array, or one of the dependencies changes on every render.
  const [hydrated, setHydrated] = useState(false)

  // Hydrate once on mount
  useEffect(() => {
    if (!hydrated) {
      game.hydrate(persisted)
      setHydrated(true) // hydrate only once per mount
    }
  }, [hydrated, persisted, game])

  // Persist state change after hydration
  useEffect(() => {
    if (hydrated) {
      setPersisted({ guesses: game.guesses, remaining: game.remaining })
    }
  }, [hydrated, game.guesses, game.remaining, setPersisted])

  // NOTE: Track previous word to detect actual changes
  //    const prevWordRef = useRef(word)
  //    useEffect(() => { // Only reset if word actually changed (not on initial mount)
  //      if (prevWordRef.current !== word) { setPersisted({ guesses: [], remaining: maxAttempts }); setHydrated(false) }
  //      prevWordRef.current = word
  //    }, [word, maxAttempts, setPersisted])

  // Reset persistence if puzzle changes
  // NOTE: No need to manually reset since the daily key (hangman-hard-20260116) already ensures a fresh state each day.
  useEffect(() => {
    setPersisted({ guesses: [], remaining: maxAttempts }) // setHydrated(false) // WARNING: disabled this as it resets the state!
  }, [word, maxAttempts, difficulty, setPersisted])

  return game
}

// ============================================================================
// Component
// ============================================================================

function RouteComponent() {
  const difficulty: Difficulty = "medium"
  const maxAttempts = difficultyToMaxIncorrectGuesses[difficulty]

  const todaysString = getTodayString()
  const todaysSeed = getDailySeed(todaysString)

  const letters = "abcdefghijklmnopqrstuvwxyz".split("") // WILL REACT COMPILER memoize this?

  const { word, hint } = useMemo(() => {
    const rows = data[difficulty]
    return rows[todaysSeed % rows.length]
  }, [todaysSeed, difficulty])

  const game = useDailyGamePersistenceAdapter(word, maxAttempts, difficulty)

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
