import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import validWordleWords from "@/data/wordle/valid-wordle-words-frequencies-sorted.txt?raw" // See: https://gist.github.com/kelleyglenn/4a2337865a1504de4ae4aca2bde81f28
import { useGamePersistence } from "@/hooks/persistence/useGamePersistence"
import { useGameStats } from "@/hooks/stats/useGameStats"
import { cn } from "@/lib/utils"
import { GameTitleBar } from "@/routes/games/-components/game-title-bar"
import { getDailySeed, getTodayISOString } from "@/utils/date"
import { createFileRoute } from "@tanstack/react-router"
import React, { useReducer, useState } from "react"

export const Route = createFileRoute("/games/wordle")({
  component: RouteComponent,
  loader: () => {
    const words = validWordleWords
      .split("\n")
      .map((w) => w.trim())
      .filter(Boolean)
    const date = getTodayISOString()
    return {
      wordleWord: words[getDailySeed(date) % words.length],
      wordList: new Set(words),
      maxAttempts: 6,
      date,
    }
  },
  errorComponent: () => (
    <>
      <GameTitleBar title="Wordle" date={getTodayISOString()} />
      <Separator />
      <div className="flex min-h-[80vh] items-center justify-center p-4">
        <div className="mt-8 w-full max-w-md space-y-8">
          <p>Something went wrong</p>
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
  const isLost = state.guesses.length > maxAttempts
  const isOver = isWon || isLost

  const guess = (word: string) => dispatch({ type: "guess", word })
  const hydrate = (state: GameState) => dispatch({ type: "hydrate", state })
  const reset = () => dispatch({ type: "reset" })

  return { state, isWon, isLost, isOver, guess, hydrate, reset }
}

function RouteComponent() {
  const { wordleWord, wordList, maxAttempts, date } = Route.useLoaderData()

  const game = useGameWordle(wordleWord, maxAttempts)

  useGamePersistence(game.state, game.hydrate, idbKey)
  useGameStats(game, idbKey)

  const [inputWord, setInputWord] = useState("")
  const handleSubmit = () => {
    if (inputWord.trim().length != wordleWord.length) return
    if (game.state.guesses.includes(inputWord.trim())) return
    if (!wordList.has(inputWord.trim())) return
    game.guess(inputWord.trim().toLowerCase())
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
          <div className="mx-auto flex w-fit flex-col justify-center gap-1.5 uppercase">
            {Array(maxAttempts)
              .fill("")
              .map((_, i) => (
                <div key={`row-${i}`} className="flex gap-1.5">
                  {Array(wordleWord.length)
                    .fill("")
                    .map((_, j) => (
                      <div
                        key={`col-${j}`}
                        className={cn("flex size-14 items-center justify-center border", {
                          "bg-green-500": game.state.guesses.length > i && game.state.guesses[i][j] === wordleWord[j], // matches
                          "bg-yellow-500":
                            game.state.guesses.length > i &&
                            game.state.guesses[i][j] != wordleWord[j] &&
                            wordleWord.includes(game.state.guesses[i][j]),
                          "bg-gray-500":
                            game.state.guesses.length > i && !wordleWord.includes(game.state.guesses[i][j]),
                        })}
                      >
                        {game.state.guesses.length > i ? game.state.guesses[i][j] : " "}
                      </div>
                    ))}
                </div>
              ))}
          </div>

          <div className="space-y-4">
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
              className="uppercase"
            />
            <Button
              disabled={game.isOver || inputWord.trim().length != wordleWord.length || !wordList.has(inputWord.trim())}
              className="w-full"
              variant="outline"
              onClick={handleSubmit}
            >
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
