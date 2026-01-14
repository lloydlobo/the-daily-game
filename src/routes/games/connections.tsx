// src/routes/games/connections.tsx
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils.ts"
import { GameTitleBar } from "@/routes/games/-components/game-title-bar"
import {
  type GamesTableRow,
  getGameLoaderData,
  getGameMetadata,
  insertGameResult,
  saveGameMetadata,
  updateGameStats,
} from "@/utils/db"
import { createFileRoute } from "@tanstack/react-router"
import { useEffect, useMemo, useState } from "react"

// Game ID for this route
export const gameCodeUrl = "connections" // game code

// Categories for the puzzle
type Category = {
  name: string
  color: string
  words: string[]
}

const categories: Category[] = [
  { name: "React Hooks", color: "bg-yellow-600", words: ["useState", "useEffect", "useRef", "useMemo"] },
  { name: "Array Methods", color: "bg-green-600", words: ["map", "filter", "reduce", "forEach"] },
  { name: "CSS Units", color: "bg-blue-600", words: ["px", "rem", "em", "vh"] },
  { name: "Git Commands", color: "bg-purple-600", words: ["commit", "push", "pull", "merge"] },
]

// ---- Route-local metadata table ----
type Metadata = {
  selected: string[]
  solved: Category[]
  mistakes: number
  completed: boolean
}

// ----------------------
// Route definition
// ----------------------
export const Route = createFileRoute(`/games/${gameCodeUrl}`)({
  loader: async () => {
    return await getGameLoaderData(gameCodeUrl)
  },
  component: RouteComponent,
})

// ----------------------
// Main route component
// ----------------------
function RouteComponent() {
  const { game } = Route.useLoaderData()
  const title = game.name

  return (
    <>
      <GameTitleBar title={title} />
      <hr />

      <div className="mt-8 flex flex-col items-center gap-4 px-4">
        <ConnectionsPlay game={game} />
      </div>
    </>
  )
}

// ----------------------
// Play mode component
// ----------------------
const ConnectionsPlay = ({ game }: { game: GamesTableRow }) => {
  const [selected, setSelected] = useState<string[]>([])
  const [solved, setSolved] = useState<Category[]>([])
  const [mistakes, setMistakes] = useState(0)
  const [completed, setCompleted] = useState(false)

  // State persistence • Correct usage, but revealed a logic bug. •	Fix word reshuffling bug.
  //
  // Problem: allWords is recalculated and sorted randomly on every render.
  //          This causes the game board to shuffle every time a user selects a word.
  //
  // Fix:     Wrap allWords in useMemo so it stays stable across renders unless the categories themselves change.
  const allWords = useMemo(() => categories.flatMap((cat) => cat.words).sort(() => Math.random() - 0.5), [categories])

  // Load persisted metadata on mount
  useEffect(() => {
    const loadMetadata = async () => {
      // const metadata = await getMetadata(game.id)
      const metadata = await getGameMetadata<Metadata>(gameCodeUrl, game.id)
      if (metadata) {
        setSelected(metadata.selected)
        setSolved(metadata.solved)
        setMistakes(metadata.mistakes)
        setCompleted(metadata.completed)
      }
    }
    loadMetadata()
  }, [game.id])

  const toggleWord = (word: string) => {
    if (selected.includes(word)) {
      setSelected(selected.filter((w) => w !== word))
    } else if (selected.length < 4) {
      setSelected([...selected, word])
    }
  }

  const checkGuess = async () => {
    const match = categories.find((cat) => selected.length === 4 && selected.every((w) => cat.words.includes(w)))

    let newSolved = solved
    let newMistakes = mistakes

    if (match) {
      newSolved = [...solved, match]
      setSolved(newSolved)
      setSelected([])
    } else {
      newMistakes = mistakes + 1
      setMistakes(newMistakes)
      setSelected([])
    }

    const isComplete = newSolved.length === 4 || newMistakes >= 4

    if (isComplete) {
      const win = newSolved.length === 4
      await insertGameResult(game.id, { win, score: newMistakes })
      await updateGameStats(game.id, win)
      // await saveMetadata(game.id, { selected: [], solved: newSolved, mistakes: newMistakes, completed: true })
      await saveGameMetadata<Metadata>(gameCodeUrl, game.id, {
        selected: [],
        solved: newSolved,
        mistakes: newMistakes,
        completed: true,
      })
      setCompleted(true)
    } else {
      // await saveMetadata(game.id, { selected: [], solved: newSolved, mistakes: newMistakes, completed: false })
      await saveGameMetadata<Metadata>(gameCodeUrl, game.id, {
        selected: [],
        solved: newSolved,
        mistakes: newMistakes,
        completed: false,
      })
    }
  }

  const availableWords = allWords.filter((w) => !solved.some((cat) => cat.words.includes(w)))

  // ---- Completed view ----
  if (completed) {
    return (
      <div className="flex w-full flex-col items-center gap-4">
        <p className="mb-4 text-xl font-bold">{solved.length === 4 ? "You won!" : "Better luck next time!"}</p>
        <p className="mb-4">Score (mistakes): {mistakes}</p>

        {categories.map((cat, i) => (
          <div key={i} className={`w-full ${cat.color} rounded-lg p-4`}>
            <p className="mb-2 text-center font-bold">{cat.name}</p>
            <p className="text-center">{cat.words.join(", ")}</p>
          </div>
        ))}

        <Button
          onClick={async () => {
            // await saveMetadata(game.id, { selected: [], solved: [], mistakes: 0, completed: false })
            await saveGameMetadata<Metadata>(gameCodeUrl, game.id, {
              selected: [],
              solved: [],
              mistakes: 0,
              completed: false,
            })
            setSelected([])
            setSolved([])
            setMistakes(0)
            setCompleted(false)
          }}
          className="mt-4 rounded-full px-6 py-2"
        >
          Play Again
        </Button>
      </div>
    )
  }

  // ---- Main gameplay view ----
  return (
    <div className="flex w-full flex-col items-center gap-4">
      {solved.map((cat, i) => (
        <div key={i} className={`w-full ${cat.color} rounded-lg p-4`}>
          <p className="mb-2 text-center font-bold">{cat.name}</p>
          <p className="text-center">{cat.words.join(", ")}</p>
        </div>
      ))}

      {availableWords.length > 0 && mistakes < 4 && (
        <>
          <div className="grid w-full grid-cols-4 gap-2">
            {availableWords.map((word) => (
              <Button
                key={word}
                onClick={() => toggleWord(word)}
                className={cn(
                  "rounded-lg p-4 font-semibold transition-colors",
                  selected.includes(word) ? "bg-accent text-accent-foreground" : "bg-card text-card-foreground"
                )}
              >
                {word}
              </Button>
            ))}
          </div>

          <div className="flex gap-2">
            <Button
              onClick={checkGuess}
              disabled={selected.length !== 4}
              variant={"secondary"}
              className="rounded-full px-6 py-2 disabled:opacity-50"
            >
              Submit
            </Button>
            <Button onClick={() => setSelected([])} className="rounded-full border-2 border-black px-6 py-2">
              Deselect All
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
