import { cn } from "@/lib/utils"
import { getDailySeed, getTodayString } from "@/utils/date"
import { createFileRoute } from "@tanstack/react-router"
import { useMemo, useState } from "react"

export const Route = createFileRoute("/games/hangman")({
  component: RouteComponent,
})

type Difficulty = "easy" | "medium" | "hard"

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

type WordLetter = {
  id: number
  letter: string
  guessed: boolean
}

function RouteComponent() {
  const difficulty: Difficulty = "easy"

  const todaysString = getTodayString()
  const todaysSeed = getDailySeed(todaysString)

  const { word, hint } = useMemo(() => {
    const rows = data[difficulty]
    const row = rows[todaysSeed % rows.length]
    return { word: row.word, hint: row.hint }
  }, [todaysSeed, difficulty])

  const [targetLetters, setTargetLetters] = useState<WordLetter[]>(
    word.split("").map((letter, i) => ({
      id: i,
      letter: letter,
      guessed: letter === " " /* spaces start revealed */,
    }))
  )

  const [guessedLetters, setGuessedLetters] = useState<Set<string>>(new Set())
  const [incorrectGuesses, setIncorrectGuesses] = useState(0)

  const handleClick = (letter: string) => {
    setGuessedLetters((x) => new Set(x).add(letter))
    if (word.includes(letter)) {
      setTargetLetters((letters) => letters.map((x) => (x.letter === letter ? { ...x, guessed: true } : x)))
    } else {
      setIncorrectGuesses((x) => x + 1)
    }
  }

  const maxIncorrectGuesses = difficultyToMaxIncorrectGuesses[difficulty]
  const isGameWon = targetLetters.every((x) => x.guessed)
  const isGameLost = incorrectGuesses >= maxIncorrectGuesses
  const isGameOver = isGameWon || isGameLost

  const bars = Array.from({ length: maxIncorrectGuesses }, (_, i) => i) // [0...5]

  return (
    <div className="mt-8 space-y-10">
      {/* Gameplay: Target */}
      <p className="text-center text-4xl uppercase">{hint}</p>

      {/* Gameplay: Guesses */}
      <div className="flex items-center justify-center gap-6">
        {targetLetters.map((target) => (
          <div key={target.id} className={cn("size-10", target.guessed ? "" : "border-primary border-b-5")}>
            {target.guessed ? (
              <span className="size-8 text-center font-mono text-4xl uppercase">{target.letter}</span>
            ) : (
              <span></span>
            )}
          </div>
        ))}
      </div>

      {/* Keys */}
      <div className={cn("mx-auto w-fit select-none", isGameOver && "cursor-default opacity-25")}>
        <div className="grid grid-cols-6 gap-4">
          {"abcdefghijklmnopqrstuvwxyz".split("").map((c, i) => (
            <button
              key={`${c}-${i}`}
              className={cn(
                "size-16 border-4 text-center font-mono text-4xl uppercase",
                guessedLetters.has(c) && "opacity-25"
              )}
              onClick={() => handleClick(c)}
              disabled={guessedLetters.has(c) || isGameOver}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* HUD: LifeBar */}
      <div className="flex items-center justify-center">
        <div className="flex h-16 items-end gap-3">
          {[...bars].reverse().map((index) => {
            const isSpent = index < incorrectGuesses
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
      {isGameOver && <p className="text-center text-3xl uppercase">{isGameWon ? "Game Won!" : "Game Lost"}</p>}
    </div>
  )
}
