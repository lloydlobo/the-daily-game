// routes/games/spelling-bee.tsx
import { Button } from "@/components/ui/button"
import { GameTitleBar } from "@/routes/games/-components/game-title-bar.tsx"
import { getTodayString } from "@/utils/date.ts"
import { type GamesTableRow, getGameLoaderData, insertGameResult, updateGameStats } from "@/utils/db"
import { createFileRoute } from "@tanstack/react-router"
import { get, update } from "idb-keyval"
import { useEffect, useState } from "react"

export const gameId = "spelling-bee"

export const Route = createFileRoute(`/games/${gameId}`)({
  loader: async () => getGameLoaderData(gameId),
  component: RouteComponent,
})

function RouteComponent() {
  const { game, todayResult } = Route.useLoaderData()
  const title = game.name

  return (
    <>
      <GameTitleBar title={title} />
      <hr />
      <div className="mt-8 flex flex-col items-center gap-4 px-4">
        <SpellingBee game={game} todayResult={todayResult} />
      </div>
    </>
  )
}

// ---- Route-local metadata table ----
type Metadata = {
  foundWords: string[]
  mistakes: number
  completed: boolean
  finishedAt: string
}

const metadataKey = "game_metadata_spelling-bee"

async function getMetadata(gameIdNum: number): Promise<Metadata | null> {
  const rows: Record<string, Metadata> = (await get(metadataKey)) || {}
  const key = `${gameIdNum}|${getTodayString()}`
  return rows[key] ?? null
}

async function saveMetadata(gameIdNum: number, data: Metadata) {
  const key = `${gameIdNum}|${getTodayString()}`
  await update(metadataKey, (rows: Record<string, Metadata> = {}) => {
    rows[key] = data
    return rows
  })
}

// ---- Spelling Bee Component ----
type SpellingBeeProps = {
  game: GamesTableRow
  todayResult: { completed: boolean; score: number } | null
}

const SpellingBee = ({ game, todayResult }: SpellingBeeProps) => {
  const centerLetter = "E"
  const outerLettersInitial = ["C", "O", "D", "R", "A", "T"]
  const allLettersInitial = [centerLetter, ...outerLettersInitial]

  const validWords = ["CODE", "CODER", "CREATE", "CREATOR", "REACT", "TRADE", "EARED"]

  const [currentWord, setCurrentWord] = useState("")
  const [foundWords, setFoundWords] = useState<string[]>([])
  const [mistakes, setMistakes] = useState(0)
  const [completed, setCompleted] = useState(false)
  const [message, setMessage] = useState("")
  const [outerLetters, setOuterLetters] = useState([...outerLettersInitial])

  // Load persisted metadata on mount
  useEffect(() => {
    const loadMetadata = async () => {
      const metadata = await getMetadata(game.id)
      if (metadata) {
        setFoundWords(metadata.foundWords)
        setMistakes(metadata.mistakes)
        setCompleted(metadata.completed)
      }
    }
    loadMetadata()
  }, [game.id])

  const addLetter = (letter: string) => setCurrentWord(currentWord + letter)
  const deleteLetter = () => setCurrentWord(currentWord.slice(0, -1))

  const shuffleLetters = () => {
    const shuffled = [...outerLetters].sort(() => Math.random() - 0.5)
    setOuterLetters(shuffled)
    setMessage("Shuffled!")
  }

  const endGame = async (isWin: boolean, finalMistakes: number, finalWords: string[]) => {
    await insertGameResult(game.id, { win: isWin, score: finalMistakes })
    await updateGameStats(game.id, isWin)

    const metadata: Metadata = {
      foundWords: finalWords,
      mistakes: finalMistakes,
      completed: true,
      finishedAt: new Date().toISOString(),
    }
    await saveMetadata(game.id, metadata)
    setCompleted(true)
  }

  const submitWord = async () => {
    if (currentWord.length < 4) {
      setMessage("Too short")
      return
    }
    if (!currentWord.includes(centerLetter)) {
      setMessage("Missing center letter")
      return
    }
    if (!currentWord.split("").every((l) => allLettersInitial.includes(l))) {
      setMessage("Invalid letters")
      return
    }
    if (foundWords.includes(currentWord)) {
      setMessage("Already found")
      return
    }

    if (validWords.includes(currentWord)) {
      const newFoundWords = [...foundWords, currentWord]
      setFoundWords(newFoundWords)
      setMessage("Good!")
      setCurrentWord("")

      const isComplete = newFoundWords.length === validWords.length

      if (isComplete) {
        await endGame(true, mistakes, newFoundWords)
      } else {
        const metadata: Metadata = { foundWords: newFoundWords, mistakes, completed: false, finishedAt: "" }
        await saveMetadata(game.id, metadata)
      }
    } else {
      const newMistakes = mistakes + 1
      setMistakes(newMistakes)
      setMessage("Not in word list")
      setCurrentWord("")

      const isComplete = newMistakes >= 4

      if (isComplete) {
        await endGame(false, newMistakes, foundWords)
      } else {
        const metadata: Metadata = { foundWords, mistakes: newMistakes, completed: false, finishedAt: "" }
        await saveMetadata(game.id, metadata)
      }
    }
  }

  // ---- Completed / Play Again view ----
  if (completed) {
    return (
      <div className="flex flex-col items-center gap-4 text-center">
        <h2 className="mb-2 text-xl font-bold">Game Completed</h2>
        <p>Mistakes: {mistakes}</p>
        <p className="mb-2">Words found today:</p>
        <div className="flex flex-wrap justify-center gap-2">
          {foundWords.map((word) => (
            <span key={word} className="bg-card text-card-foreground rounded px-3 py-1 font-semibold">
              {word}
            </span>
          ))}
        </div>
        <Button
          onClick={async () => {
            await saveMetadata(game.id, { foundWords: [], mistakes: 0, completed: false, finishedAt: "" })
            setFoundWords([])
            setMistakes(0)
            setCompleted(false)
            setCurrentWord("")
            setMessage("")
            setOuterLetters([...outerLettersInitial])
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
    <div className="flex flex-col items-center gap-6">
      <div className="text-center">
        <h2 className="mb-2 text-xl font-bold">Spelling Bee</h2>
        <p className="text-sm">
          Score: {foundWords.length}/{validWords.length} | Mistakes remaining: {4 - mistakes}
        </p>
      </div>

      <div className="relative h-64 w-64">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <button
            onClick={() => addLetter(centerLetter)}
            className="h-16 w-16 rounded-lg bg-yellow-500 text-2xl font-bold"
          >
            {centerLetter}
          </button>
        </div>

        {outerLetters.map((letter, i) => {
          const angle = (i * 60 * Math.PI) / 180
          const x = Math.cos(angle) * 80
          const y = Math.sin(angle) * 80
          return (
            <button
              key={i}
              onClick={() => addLetter(letter)}
              className="bg-card text-card-foreground hover:bg-card/50 absolute top-1/2 left-1/2 h-16 w-16 rounded-lg text-2xl font-bold"
              style={{ transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))` }}
            >
              {letter}
            </button>
          )
        })}
      </div>

      <div className="text-center">
        <p className="mb-2 h-8 font-mono text-2xl">{currentWord || " "}</p>
        {message && <p className="text-sm font-semibold">{message}</p>}
      </div>

      <div className="flex gap-2">
        <Button onClick={deleteLetter} className="rounded-full border-2 px-4 py-2">
          Delete
        </Button>
        <Button onClick={shuffleLetters} className="rounded-full border-2 px-4 py-2">
          Shuffle
        </Button>
        <Button onClick={submitWord} className="rounded-full bg-black px-6 py-2 text-white">
          Enter
        </Button>
      </div>

      {foundWords.length > 0 && (
        <div className="text-center">
          <p className="mb-2 font-bold">
            Found: {foundWords.length}/{validWords.length}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {foundWords.map((word) => (
              <span key={word} className="bg-card text-card-foreground rounded px-2 py-1 font-semibold">
                {word}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
