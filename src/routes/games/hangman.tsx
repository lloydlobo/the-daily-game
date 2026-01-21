import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { useGamePersistence } from "@/hooks/persistence/useGamePersistence"
import { useGameStats } from "@/hooks/stats/useGameStats"
import { cn } from "@/lib/utils"
import { GameTitleBar } from "@/routes/games/-components/game-title-bar"
import { RouteErrorComponent } from "@/routes/games/-components/route-error-component"
import { getDailySeed, getTodayISOString } from "@/utils/date"
import { createFileRoute } from "@tanstack/react-router"
import { useEffect, useMemo, useReducer } from "react"

export const Route = createFileRoute("/games/hangman")({
  component: RouteComponent,
  errorComponent: ({ error }) => <RouteErrorComponent error={error} title={"Hangman"} />,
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
      <div className="flex min-h-[80vh] flex-col items-center justify-center p-4">
        <div className="w-full max-w-2xl space-y-8 md:space-y-10">
          <p className="text-center text-lg uppercase md:text-3xl">{hint}</p>

          {/* LetterBoxes */}
          <div className="flex flex-wrap items-center justify-center gap-2 md:gap-4">
            {game.revealedLetters.map((item, i) => (
              <div
                key={i}
                className={cn(
                  "size-3 md:size-5 lg:size-6",
                  item.revealed ? "" : "border-primary border-b-2 md:border-b-4"
                )}
              >
                {item.revealed ? (
                  <span className="flex size-full items-center justify-center text-center font-mono text-2xl uppercase md:text-4xl">
                    {item.char}
                  </span>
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
            <div className="grid max-w-2xl grid-cols-7 gap-1 md:gap-3">
              {letters.map((letter) => {
                const guessed = game.state.guesses.includes(letter)
                const isCorrect = word.toLowerCase().includes(letter)

                return (
                  <Button
                    key={letter}
                    onClick={() => game.guess(letter)}
                    disabled={guessed || game.isOver}
                    variant={"outline"}
                    className={cn(
                      "size-10 rounded-lg border text-center font-mono text-xl uppercase transition-all active:scale-95 disabled:cursor-not-allowed disabled:active:scale-100 md:size-14 md:border-2 md:text-3xl",
                      guessed
                        ? isCorrect
                          ? "border-green-600 bg-green-900/50 text-green-300"
                          : "border-red-600 bg-red-900/50 text-red-300"
                        : "border-slate-600 hover:border-slate-500",
                      guessed && "opacity-75"
                    )}
                  >
                    {letter}
                  </Button>
                )
              })}
            </div>
          </div>

          {/* LifeBar */}
          <div className="flex items-center justify-center">
            <div className="flex h-16 items-end gap-1 md:gap-3">
              {/* Reverse the bars for a better user experience */}
              {Array.from({ length: maxAttempts }, (_, i) => i)
                .reverse()
                .map((index) => {
                  const isSpent = index >= game.state.remaining
                  return (
                    <div
                      key={index}
                      className={cn(
                        "w-2 rounded-full transition-all duration-300 md:w-4",
                        isSpent ? "bg-muted h-6 md:h-8" : "bg-primary shadow-primary/25 h-10 shadow-lg md:h-12"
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
      </div>
    </>
  )
}
