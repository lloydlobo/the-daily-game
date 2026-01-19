import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { useGamePersistence } from "@/hooks/persistence/useGamePersistence"
import { useGameStats } from "@/hooks/stats/useGameStats"
import { cn } from "@/lib/utils"
import { GameTitleBar } from "@/routes/games/-components/game-title-bar"
import { getDailySeed, getTodayISOString } from "@/utils/date"
import { createFileRoute } from "@tanstack/react-router"
import React, { useReducer, useState } from "react"
import { validWordleWordsSet } from "@/data/wordle/constants"

export const Route = createFileRoute("/games/wordle")({
  component: RouteComponent,
  loader: () => {
    const date = getTodayISOString()
    const wordleWord = Array.from(validWordleWordsSet)[getDailySeed(date) % validWordleWordsSet.size]
    return {
      wordleWord,
      wordleWordsSet: validWordleWordsSet,
      maxAttempts: 6,
      date,
    }
  },
  errorComponent: ({ error }) => (
    <>
      <GameTitleBar title="Wordle" date={getTodayISOString()} />
      <Separator />
      <div className="flex min-h-[80vh] items-center justify-center p-4">
        <div className="mt-8 w-full max-w-md space-y-8">
          <p>Something went wrong</p>
          <p>{error.message}</p>
        </div>
      </div>
    </>
  ),
})

const idbKey = "wordle"

type GameState = {
  guesses: string[]
  lastGuessedWord: string
}

type GameAction = { type: "guess"; word: string } | { type: "reset" } | { type: "hydrate"; state: GameState }

const createInitialGameState = (): GameState => ({ guesses: [], lastGuessedWord: "" })

function reducerFn(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "guess":
      return {
        guesses: [...state.guesses, action.word.trim().toLowerCase()],
        lastGuessedWord: action.word.trim().toLowerCase(),
      }
    case "hydrate":
      return action.state
    case "reset":
      return createInitialGameState()
  }
}

const useGameWordle = (wordleWord: string, maxAttempts: number, initialState?: GameState) => {
  const [state, dispatch] = useReducer(reducerFn, initialState ?? createInitialGameState())

  const isWon = state.lastGuessedWord === wordleWord
  const isLost = state.guesses.length >= maxAttempts && !isWon
  const isOver = isWon || isLost

  const guess = (word: string) => dispatch({ type: "guess", word })
  const hydrate = (state: GameState) => dispatch({ type: "hydrate", state })
  const reset = () => dispatch({ type: "reset" })

  return { state, isWon, isLost, isOver, guess, hydrate, reset }
}

function RouteComponent() {
  const { wordleWord, wordleWordsSet, maxAttempts, date } = Route.useLoaderData()

  const game = useGameWordle(wordleWord, maxAttempts)

  useGamePersistence(game.state, game.hydrate, idbKey)
  useGameStats(game, idbKey)

  const [inputWord, setInputWord] = useState("")
  const [isInvalidWord, setIsInvalidWord] = useState(false)
  const handleSubmit = () => {
    const word = inputWord.trim().toLowerCase()
    if (!isValidGuess(word, wordleWord) || game.state.guesses.includes(word) || !wordleWordsSet.has(word)) {
      setIsInvalidWord(true)
      setTimeout(() => {
        setIsInvalidWord(false)
        setInputWord("")
      }, 1500)
      return
    }
    game.guess(word)
    setInputWord("")
  }
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => setInputWord(e.target.value)
  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => e.key === "Enter" && handleSubmit()

  return (
    <>
      <GameTitleBar title="Wordle" date={date} />
      <Separator />
      <div className="flex min-h-[70vh] items-center justify-center p-4">
        <div className="mt-8 w-full max-w-md space-y-8">
          {/* Wordle Game Grid */}
          <div
            role="grid"
            aria-rowcount={maxAttempts}
            aria-colcount={wordleWord.length}
            className="mx-auto flex w-fit flex-col justify-center gap-1.5 uppercase"
          >
            {Array(maxAttempts)
              .fill("")
              .map((_, i) => (
                <div role="row" key={`row-${i}`} className="flex gap-1.5">
                  {Array(wordleWord.length)
                    .fill("")
                    .map((_, j) => {
                      const letter = game.state.guesses[i]?.[j] ?? ""
                      const status: LetterStatus = getLetterStatus(letter, wordleWord[j], wordleWord)
                      const statusClass = statusClasses[status]
                      const statusDescription = statusDescriptions[status]
                      return (
                        <div
                          key={`gridcell-${j}`}
                          role="gridcell"
                          aria-colindex={j + 1}
                          aria-rowindex={i + 1}
                          aria-label={`Row ${i + 1}, Column ${j + 1}, ${statusDescription}`}
                          aria-live="polite"
                          className={cn("flex size-14 items-center justify-center border", statusClass)}
                        >
                          {letter || " "}
                        </div>
                      )
                    })}
                </div>
              ))}
          </div>

          {/* Game Input */}
          <div className="~w-fit ~mx-auto space-y-4">
            <Label htmlFor="input-word" className="sr-only">
              Guess
            </Label>
            <Input
              type="text"
              id="input-word"
              maxLength={wordleWord.length}
              minLength={wordleWord.length}
              value={inputWord}
              autoFocus
              onChange={handleInputChange}
              onKeyDown={handleInputKeyDown}
              placeholder="TYPE YOUR GUESS..."
              disabled={game.isOver}
              className={cn(
                "placeholder:text-muted-foreground/50 text-center text-[1.125rem]! tracking-widest uppercase placeholder:text-xs",
                isInvalidWord &&
                  "focus-visible:border-destructive focus-visible:text-destructive border-destructive text-destructive animate-bounce transition-all"
              )}
            />
            <Button disabled={game.isOver} className="w-full" variant="outline" onClick={handleSubmit}>
              GUESS
            </Button>
          </div>

          {/* Game Over Message */}
          {game.isOver && (
            <div className="animate-in fade-in slide-in-from-bottom-4 space-y-4 text-center duration-500">
              <p className="text-3xl font-bold tracking-wider uppercase">
                {game.isWon ? "🎉 Victory!" : "💀 Game Over"}
              </p>
              {game.isLost && (
                <p className="text-muted-foreground text-2xl">
                  The word was: <span className="text-primary font-semibold uppercase">{wordleWord}</span>
                </p>
              )}
              <Button className="w-full" onClick={game.reset} variant={"outline"}>
                PLAY AGAIN
              </Button>
            </div>
          )}

          {/* Developer Mode */}
          {import.meta.env.DEV && (
            <div className="space-y-4">
              <Button variant="outline" className="w-full" onClick={game.reset}>
                DEBUG: RESET
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => game.guess(wordleWord)}
                disabled={game.isOver}
              >
                DEBUG: HINT
              </Button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

function isValidGuess(word: string, wordleWord: string) {
  return /^[a-z]+$/i.test(word.trim()) && word.trim().length === wordleWord.length
}

type LetterStatus = "correct" | "misplaced" | "incorrect" | "empty"

function getLetterStatus(letter: string, targetLetter: string, targetWord: string): LetterStatus {
  if (letter === targetLetter) return "correct"
  if (letter && targetWord.includes(letter)) return "misplaced"
  return letter ? "incorrect" : "empty"
}

const statusClasses: Record<LetterStatus, string> = {
  correct: "bg-green-500 dark:bg-green-800",
  misplaced: "bg-yellow-300 dark:bg-yellow-800",
  incorrect: "bg-muted",
  empty: "bg-transparent",
} as const

const statusDescriptions: Record<LetterStatus, string> = {
  correct: "Correct letter in correct position",
  misplaced: "Correct letter in wrong position",
  incorrect: "Letter not in word",
  empty: "Not guessed yet",
} as const
