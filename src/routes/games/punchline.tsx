import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { games } from "@/games/registry"
import { useGamePersistence } from "@/hooks/persistence/useGamePersistence"
import { useGameStats } from "@/hooks/stats/useGameStats"
import { cn } from "@/lib/utils"
import { GameTitleBar } from "@/routes/games/-components/game-title-bar"
import { RouteErrorComponent } from "@/routes/games/-components/route-error-component"
import { getDailySeed, getTodayISOString } from "@/utils/date"
import { seededSattoloDerangement, seededShuffle } from "@/utils/permutations"
import { createFileRoute } from "@tanstack/react-router"
import { useReducer, useState } from "react"

export const Route = createFileRoute("/games/punchline")({
  component: RouteComponent,
  errorComponent: ({ error }) => <RouteErrorComponent error={error} title={"Punchline"} />,
  loader: () => {
    const date = getTodayISOString()
    const seed = getDailySeed(date)
    const gameConfig = games.find((x) => x.id === "punchline")!
    const data = [
      { setup: "What is a fish without an eye?", punchline: "Fsh" },
      { setup: "Why don't eggs tell jokes?", punchline: "They'd crack up" },
      { setup: "Velcro.", punchline: "What a ripoff" },
      { setup: "Why don't scientists trust atoms?", punchline: "Because they make up everything" },
      { setup: "What do you call fake spaghetti?", punchline: "An impasta" },
      { setup: "Why did the scarecrow win an award?", punchline: "Because he was outstanding in his field" },
      { setup: "I only know 25 letters of the alphabet.", punchline: "I don't know y" },
      { setup: "Why don't skeletons fight each other?", punchline: "They don't have the guts" },
      { setup: "What do you call cheese that isn't yours?", punchline: "Nacho cheese" },
      { setup: "Why did the math book look sad?", punchline: "It had too many problems" },
      { setup: "What do you call a factory that makes okay products?", punchline: "A satisfactory" },
      { setup: "Why can't your nose be 12 inches long?", punchline: "Because then it would be a foot" },
      { setup: "What did the grape do when it got stepped on?", punchline: "Nothing but let out a little wine" },
      { setup: "Why did the bicycle fall over?", punchline: "It was two-tired" },
    ]
    const entriesToShow = 5
    const maxAttempts = 4 // mistakes allowed
    console.assert(data.length >= maxAttempts)
    const puzzleEntries = seededShuffle(data, seed).slice(0, entriesToShow)
    const shuffledPuzzleEntries = genPuzzleBoardFromEntries(puzzleEntries, seed).map((x) => ({
      ...x,
      solvedSetup: false,
      solvedPunchline: false,
    }))
    return { gameConfig, date, seed, puzzleEntries, shuffledPuzzleEntries, maxAttempts }
  },
})

function RouteComponent() {
  const { gameConfig, date, puzzleEntries, shuffledPuzzleEntries, maxAttempts } = Route.useLoaderData()

  // NOTE: Reading the humor quickly is the skill.
  const game = useGamePunchline(puzzleEntries, shuffledPuzzleEntries, maxAttempts)
  useGamePersistence(game.state, game.hydrate, idbKey)
  useGameStats(game, idbKey)

  const [selectedSetup, setSelectedSetup] = useState<string | null>(null)
  const [selectedPunchline, setSelectedPunchline] = useState<string | null>(null)

  const handleSelectSetup = (s: string) => {
    if (selectedSetup && selectedSetup === s) {
      setSelectedSetup(null)
      setSelectedPunchline(null)
    } else {
      setSelectedSetup(s)
    }
  }

  const handleSelectPunchline = (s: string) => {
    if (!selectedSetup) return
    if (selectedPunchline && selectedPunchline === s) {
      setSelectedPunchline(null)
      return
    }
    setSelectedPunchline(s)
    game.guess(selectedSetup, s)
    setSelectedSetup(null)
    setSelectedPunchline(null)
  }

  return (
    <>
      <GameTitleBar title={gameConfig.name} date={date} />

      <Separator />

      <div className="flex min-h-[60vh] items-center justify-center p-2 md:p-4">
        <div className="mt-4 w-full max-w-lg space-y-8 md:mt-8">
          <div className="space-y-1">
            {game.state.entries.map((entry) => (
              <div key={`${entry.setup}-${entry.punchline}`} className="grid grid-cols-2 items-center gap-1">
                <Button
                  className={cn(
                    "~uppercase inline-block text-left text-xs whitespace-pre-wrap transition-all",
                    selectedSetup === entry.setup || entry.solvedSetup ? "bg-muted scale-[0.98]" : ""
                  )}
                  variant={selectedSetup === entry.setup || entry.solvedSetup ? "link" : "outline"}
                  onClick={() => handleSelectSetup(entry.setup)}
                  disabled={entry.solvedSetup || game.isOver}
                  size="lg"
                >
                  {entry.setup}
                </Button>

                <Button
                  size="lg"
                  className={cn(
                    "~uppercase inline-block text-left text-xs whitespace-pre-wrap transition-all",
                    selectedPunchline === entry.punchline || entry.solvedPunchline ? "bg-muted scale-[0.98]" : ""
                  )}
                  variant={selectedPunchline === entry.punchline || entry.solvedPunchline ? "link" : "outline"}
                  onClick={() => handleSelectPunchline(entry.punchline)}
                  disabled={!selectedSetup || entry.solvedPunchline || game.isOver} // avoid punchlines clickable without setup
                >
                  {entry.punchline}
                </Button>
              </div>
            ))}
          </div>

          <div>
            {/* LifeBar */}
            <div className="flex items-center justify-center">
              <div className="flex h-16 items-end gap-1 sm:gap-3">
                {/* Reverse the bars for a better user experience */}
                {Array.from({ length: maxAttempts }, (_, i) => i)
                  .reverse()
                  .map((index) => (
                    <div
                      key={index}
                      className={cn(
                        "w-2 rounded-full transition-all duration-300 sm:w-4",
                        index >= game.state.remaining
                          ? "bg-muted h-6 sm:h-8"
                          : "bg-primary shadow-primary/25 h-10 shadow-lg sm:h-12"
                      )}
                    />
                  ))}
              </div>
            </div>
          </div>

          <div>
            {/* Game Over Message */}
            {(import.meta.env.DEV || game.isOver) && (
              <div className="bg-card/50 animate-in fade-in slide-in-from-bottom-4 space-y-4 rounded-lg p-8 text-center duration-500">
                <div className="space-y-2">
                  <p className="text-3xl font-bold tracking-wider uppercase">
                    {game.isWon ? "🎉 Correct!" : "💀 Out of Guesses"}
                  </p>

                  <Table className="text-xs">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Setup</TableHead>
                        <TableHead>Punchline</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {puzzleEntries.map(({ setup, punchline }) => {
                        return (
                          <TableRow key={setup}>
                            <TableCell className="text-start">{setup}</TableCell>
                            <TableCell className="text-start">{punchline}</TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                    <TableCaption>All puzzle entries.</TableCaption>
                  </Table>

                  <Button className="w-full" onClick={game.reset} variant={"outline"}>
                    RESTART
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

const idbKey = "punchline"

type GameState = {
  entries: Array<PuzzleEntry & { solvedSetup: boolean; solvedPunchline: boolean }>
  remaining: number
}

type GameAction =
  | { type: "guess"; setup: string; punchline: string; puzzleEntries: PuzzleEntry[] }
  | { type: "reset"; entries: PuzzleEntry[]; maxAttempts: number }
  | { type: "hydrate"; state: GameState }

const createInitialState = (entries: PuzzleEntry[], maxAttempts: number) => {
  return {
    entries: [...entries].map((entry) => ({ ...entry, solvedSetup: false, solvedPunchline: false })),
    remaining: maxAttempts,
  }
}

function reducerFn(state: GameState, action: GameAction) {
  switch (action.type) {
    case "guess":
      if (state.remaining <= 0) return state

      const correctEntry = state.entries.find((e) => e.setup === action.setup)
      if (!correctEntry || correctEntry.solvedSetup) return state
      const entry = action.puzzleEntries.find((entry) => entry.setup === action.setup)
      if (!entry) return state
      const isCorrect = entry.punchline === action.punchline
      if (!isCorrect) {
        return { ...state, remaining: state.remaining - 1 }
      } else {
        return {
          ...state,
          entries: state.entries.map((entry) => {
            if (entry.setup === action.setup) {
              return { ...entry, solvedSetup: true }
            } else if (entry.punchline === action.punchline) {
              return { ...entry, solvedPunchline: true }
            } else {
              return entry
            }
          }),
        }
      }
    case "reset":
      return createInitialState(action.entries, action.maxAttempts)
    case "hydrate":
      if (action.state.entries.length !== state.entries.length || action.state.remaining > state.entries.length) {
        return state // avoid corrupted UI, if daily puzzle changes, entries count changes, or schema evolves.
      }
      return action.state
  }
}

function useGamePunchline(
  puzzleEntries: PuzzleEntry[],
  shuffledPuzzleEntries: GameState["entries"],
  maxAttempts: number,
  initialState?: GameState
) {
  const [state, dispatch] = useReducer(
    reducerFn,
    initialState ?? createInitialState(shuffledPuzzleEntries, maxAttempts)
  )

  const isWon = state.entries.every((e) => e.solvedSetup && e.solvedPunchline)
  const isLost = state.remaining <= 0
  const isOver = isWon || isLost

  const guess = (setup: string, punchline: string) => dispatch({ type: "guess", setup, punchline, puzzleEntries })
  const reset = () => dispatch({ type: "reset", entries: shuffledPuzzleEntries, maxAttempts })
  const hydrate = (state: GameState) => dispatch({ type: "hydrate", state })

  return { state, isWon, isLost, isOver, guess, reset, hydrate }
}

type PuzzleEntry = { setup: string; punchline: string }

function genPuzzleBoardFromEntries(entries: PuzzleEntry[], seed: number): PuzzleEntry[] {
  const n = entries.length
  const arr = [...entries]
  const punchlines = seededSattoloDerangement(
    arr.map((x) => x.punchline),
    seed
  )
  console.assert(punchlines.length === n)
  const result: PuzzleEntry[] = seededShuffle(
    arr.map((entry, i) => ({ ...entry, punchline: punchlines[i] })),
    seed
  )
  console.assert(result.length === n)
  return result
}
