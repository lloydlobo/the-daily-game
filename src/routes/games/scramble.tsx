import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { useGamePersistence } from "@/hooks/persistence/useGamePersistence"
import { useGameStats } from "@/hooks/stats/useGameStats"
import { cn } from "@/lib/utils"
import { RouteErrorComponent } from "@/routes/games/-components/route-error-component"
import { GameTitleBar } from "@/routes/games/-components/game-title-bar"
import { getDailySeed, getTodayISOString } from "@/utils/date"
import { mulberry32 } from "@/utils/prng"
import { createFileRoute } from "@tanstack/react-router"
import { useMemo, useReducer, useState } from "react"

export const Route = createFileRoute("/games/scramble")({
  component: RouteComponent,
  errorComponent: ({ error }) => <RouteErrorComponent error={error} title={"Scramble"} />,
})

// ============================================================================
// CONFIGURATION
// ============================================================================

const idbKey = "scramble"

type Puzzle = {
  word: string
  hint: string
}

const puzzles: Puzzle[] = [
  { word: "planet", hint: "Orbits a star" },
  { word: "galaxy", hint: "Large group of stars" },
  { word: "comet", hint: "Shooting star" },
  { word: "asteroid", hint: "Space rock" },
  { word: "blackhole", hint: "Gravitational pull" },
  { word: "nebula", hint: "Gas and dust" },
  { word: "quasar", hint: "Bright star" },
  { word: "guitar", hint: "Musical instrument" },
  { word: "python", hint: "Programming language" },
  { word: "castle", hint: "Medieval fortress" },
  { word: "forest", hint: "Many trees" },
  { word: "supernova", hint: "Explosion" },
  { word: "rocket", hint: "Goes to space" },
  { word: "puzzle", hint: "Brain teaser" },
  { word: "orange", hint: "Citrus fruit" },
  { word: "window", hint: "See through glass" },
  { word: "pencil", hint: "Writing tool" },
]

// ============================================================================
// LOGIC (Reducer)
// ============================================================================

type GameState = {
  guessedWord: string
  remaining: number

  // readonly word:string // The target word
}

function createInitialGameState(maxAttempts: number): GameState {
  return {
    guessedWord: "",
    remaining: maxAttempts,
  }
}

type GameAction =
  | { type: "guess"; word: string; correctWord: string }
  | { type: "reset"; maxAttempts: number }
  | { type: "hydrate"; state: GameState }

const reducerFn = (state: GameState, action: GameAction): GameState => {
  switch (action.type) {
    case "guess":
      if (state.remaining <= 0) return state
      const isCorrect = action.word.toLowerCase() === action.correctWord.toLowerCase()
      return {
        ...state,
        guessedWord: action.word,
        remaining: isCorrect ? state.remaining : Math.max(0, state.remaining - 1),
      }
    case "hydrate":
      return action.state
    case "reset":
      return { ...createInitialGameState(action.maxAttempts) }
  }
}

// ============================================================================
// HOOK
// ============================================================================

function useScrambleGame(todayWord: string, maxAttempts: number, initialState?: GameState) {
  const [state, dispatch] = useReducer(reducerFn, initialState ?? createInitialGameState(maxAttempts))

  const isWon = state.guessedWord === todayWord
  const isLost = state.remaining <= 0
  const isOver = isWon || isLost

  const guess = (word: string) => dispatch({ type: "guess", word, correctWord: todayWord })
  const hydrate = (state: GameState) => dispatch({ type: "hydrate", state })
  const reset = () => dispatch({ type: "reset", maxAttempts })

  return { state, isOver, isWon, isLost, guess, hydrate, reset }
}

// ============================================================================
// HELPERS
// ============================================================================

const seedSortWord = (word: string, seed: number): string => {
  const chars = word.split("")
  const random = mulberry32(seed)

  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join("")
}

// ============================================================================
// COMPONENT
// ============================================================================

function RouteComponent() {
  // DAILY SEED
  const todayString = getTodayISOString()
  const todaySeed = getDailySeed(todayString)

  // GAME LOGIC
  const { word, hint } = useMemo(() => puzzles[todaySeed % puzzles.length], [todaySeed])
  const scrambledWord = seedSortWord(word, todaySeed)
  const maxAttempts = 4
  const game = useScrambleGame(word, maxAttempts)

  // GAME EFFECTS
  useGamePersistence(game.state, game.hydrate, idbKey)
  useGameStats(game, idbKey)

  // UI
  const [inputWord, setInputWord] = useState<string>("")

  const handleSubmit = () => {
    if (inputWord.trim().length === 0) return
    game.guess(inputWord.toLowerCase())
    setInputWord("")
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputWord(e.target.value.toLowerCase())
  }

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSubmit()
    }
  }

  return (
    <>
      <GameTitleBar title={"Scramble"} date={todayString} />
      <Separator />
      <div className="flex min-h-[80vh] items-center justify-center p-4">
        <div className="mt-8 w-full max-w-md space-y-8">
          <div>
            <p className="text-center text-xl uppercase">{hint}</p>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {scrambledWord.split("").map((char, i) => (
              <div
                key={`${i}-${char}`}
                className="flex size-10 items-center justify-center rounded-md border text-center text-lg font-bold uppercase"
              >
                {char}
              </div>
            ))}
          </div>

          <div>
            <div className="space-y-4">
              <Label htmlFor="input-word" className="sr-only">
                Guess
              </Label>
              <Input
                type="text"
                value={inputWord}
                id="input-word"
                placeholder="TYPE YOUR GUESS..."
                onChange={handleInputChange}
                onKeyDown={handleInputKeyDown}
                autoFocus
                maxLength={word.length}
                disabled={game.isOver}
                className="placeholder:text-muted-foreground/50 text-center text-xl! tracking-widest uppercase placeholder:text-sm"
              />
              <Button
                onClick={handleSubmit}
                disabled={inputWord.trim().length === 0 || inputWord.length !== word.length}
                className="w-full"
                variant="outline"
              >
                SUBMIT
              </Button>
            </div>
          </div>

          <div>
            {/* LifeBar */}
            <div className="flex items-center justify-center">
              <div className="flex h-16 items-end gap-1 sm:gap-3">
                {/* Reverse the bars for a better user experience */}
                {Array.from({ length: maxAttempts }, (_, i) => i)
                  .reverse()
                  .map((index) => {
                    const isSpent = index >= game.state.remaining
                    return (
                      <div
                        key={index}
                        className={cn(
                          "w-2 rounded-full transition-all duration-300 sm:w-4",
                          isSpent ? "bg-muted h-6 sm:h-8" : "bg-primary shadow-primary/25 h-10 shadow-lg sm:h-12"
                        )}
                      />
                    )
                  })}
              </div>
            </div>
          </div>

          <div>
            {/* Game Over Message */}
            {game.isOver && (
              <div className="~bg-card/50 animate-in fade-in slide-in-from-bottom-4 space-y-4 rounded-lg p-8 text-center duration-500">
                <p className="text-3xl font-bold tracking-wider uppercase">
                  {game.isWon ? "🎉 Correct!" : "💀 Out of Guesses"}
                </p>
                <div className="space-y-2">
                  <p className="text-muted-foreground">The word was:</p>
                  <p className="text-3xl font-bold">{word}</p>
                </div>
                <Button onClick={game.reset} variant={"outline"}>
                  PLAY AGAIN
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
