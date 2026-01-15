import { cn } from "@/lib/utils"
import { getDailySeed, getTodayString } from "@/utils/date"
import { createFileRoute } from "@tanstack/react-router"
import { useCallback, useMemo, useState } from "react"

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
        }
      })
    },
    [word]
  )

  const revealedLetters = useMemo(
    () =>
      word
        .split("")
        .map((char) => ({ char, revealed: char === " " || state.guesses.includes(char.toLocaleLowerCase()) })),
    [word, state.guesses]
  )

  const isWon = revealedLetters.every((x) => x.revealed)
  const isLoss = state.remaining <= 0
  const isOver = isWon || isLoss

  const game = { ...state, revealedLetters, isWon, isLoss, isOver, guess }
  return game
}

// ============================================================================
// Hook: Daily persistence
// ============================================================================

// TODO

// ============================================================================
// Hook: Adapter (game + persistence)
// ============================================================================

// TODO

// ============================================================================
// Component
// ============================================================================

function RouteComponent() {
  const difficulty: Difficulty = "easy"
  const maxMistakes = difficultyToMaxIncorrectGuesses[difficulty]
  const todaysString = getTodayString()
  const todaysSeed = getDailySeed(todaysString)

  const { word, hint } = useMemo(() => {
    const rows = data[difficulty]
    return rows[todaysSeed % rows.length]
  }, [todaysSeed, difficulty])

  const game = useHangmanGame(word, maxMistakes)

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
          {"abcdefghijklmnopqrstuvwxyz".split("").map((letter) => {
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
          {Array.from({ length: maxMistakes }, (_, i) => i)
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
