import { Button } from "@/components/ui/button"
import { useGamePersistence } from "@/hooks/persistence/useGamePersistence"
import { useGameStats } from "@/hooks/stats/useGameStats"
import { cn } from "@/lib/utils"
import { getDailySeed, getTodayISOString } from "@/utils/date"
import { createFileRoute } from "@tanstack/react-router"
import { useEffect, useMemo, useReducer } from "react"
import { GameTitleBar } from "./-components/game-title-bar"
import { Separator } from "@/components/ui/separator"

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

// ============================================================================
// Configuration
// ============================================================================

const idbKey = `hangman`

const difficulty: Difficulty = "hard"

const data: Record<Difficulty, { hint: string; word: string }[]> = {
  easy: [
    { hint: "fruit", word: "apple" },
    { hint: "fruit", word: "banana" },
    { hint: "fruit", word: "orange" },
  ],
  medium: [
    { hint: "outer space", word: "universe" },
    { hint: "technology", word: "computer" },
  ],
  hard: [
    { hint: "oxymoron", word: "restless sleep" },
    { hint: "paradox", word: "deafening silence" },
  ],
}

const difficultyToMaxIncorrectGuesses: Record<Difficulty, number> = {
  easy: 8,
  medium: 6,
  hard: 4,
}

const letters = "abcdefghijklmnopqrstuvwxyz".split("")

const letterRegExp: RegExp = /^[a-z]$/i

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
    case "hydrate":
      return action.state
    case "reset":
      return { ...createIntialState(action.word, action.maxAttempts) }
  }
}

const useHangmanGame = (word: string, maxAttempts = 0, initialState?: HangmanState) => {
  const [state, dispatch] = useReducer(reducer, initialState ?? createIntialState(word, maxAttempts))

  // ========== Derived State ==========

  const revealedLetters = word
    .split("")
    .map((char) => ({ char, revealed: char === " " || state.guesses.includes(char.toLowerCase()) }))

  const isWon = revealedLetters.every((x) => x.revealed)
  const isLost = state.remaining <= 0
  const isOver = isWon || isLost

  // ========== Public API ==========

  return {
    state,
    isWon,
    isLost,
    isOver,
    revealedLetters,
    guess: (letter: string) => dispatch({ type: "guess", letter }),
    reset: () => dispatch({ type: "reset", word, maxAttempts }),
    hydrate: (state: HangmanState) => dispatch({ type: "hydrate", state }), // Restore the authoritative state snapshot
  }
}

// ============================================================================
// Effects
// ============================================================================

function useKeyboardSupport(game: ReturnType<typeof useHangmanGame>) {
  useEffect(() => {
    if (game.isOver) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key.length !== 1) return
      if (letterRegExp.test(e.key)) game.guess(e.key)
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [game])
}

// ============================================================================
// Component
// ============================================================================

function RouteComponent() {
  // DAILY SEED
  const todayString = getTodayISOString()
  const todaysSeed = getDailySeed(todayString)

  // GAME LOGIC
  const { word, hint } = useMemo(() => {
    const rows = data[difficulty]
    return rows[todaysSeed % rows.length]
  }, [difficulty, todaysSeed])
  const maxAttempts = difficultyToMaxIncorrectGuesses[difficulty]
  const game = useHangmanGame(word, maxAttempts, undefined)

  // GAME HOOKS/EFFECTS
  useKeyboardSupport(game)
  useGamePersistence(game.state, game.hydrate, idbKey)
  useGameStats(game, idbKey)

  return (
    <>
      <GameTitleBar title={"Hangman"} date={todayString} />
      <Separator />
      <div className="mt-8 space-y-10">
        <p className="text-center text-4xl uppercase">{hint}</p>

        {/* LetterBoxes */}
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

        {/* Keyboard */}
        <div
          className={cn(
            "mx-auto w-fit transition-opacity duration-300 select-none",
            game.isOver && "cursor-default opacity-25"
          )}
        >
          <div className="grid max-w-2xl grid-cols-7 gap-3">
            {letters.map((letter) => {
              const guessed = game.state.guesses.includes(letter)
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

        {/* LifeBar */}
        <div className="flex items-center justify-center">
          <div className="flex h-16 items-end gap-3">
            {/* Reverse the bars for a better user experience */}
            {Array.from({ length: maxAttempts }, (_, i) => i)
              .reverse()
              .map((index) => {
                const isSpent = index >= game.state.remaining
                return (
                  <div
                    key={index}
                    className={cn(
                      "w-4 rounded-full transition-all duration-300",
                      isSpent ? "bg-muted h-8" : "bg-primary shadow-primary/25 h-12 shadow-lg"
                    )}
                  />
                )
              })}
          </div>
        </div>

        {/* Game Over Message */}
        {game.isOver && (
          <div className="animate-in fade-in slide-in-from-bottom-4 space-y-4 text-center duration-500">
            <p className="text-3xl font-bold tracking-wider uppercase">
              {" "}
              {game.isWon ? "🎉 Victory!" : "💀 Game Over"}
            </p>
            {game.isLost && (
              <p className="text-muted-foreground text-2xl">
                The word was: <span className="text-primary font-semibold uppercase">{word}</span>
              </p>
            )}
            <Button onClick={game.reset} variant={"outline"}>
              Play Again
            </Button>
          </div>
        )}
      </div>
    </>
  )
}
