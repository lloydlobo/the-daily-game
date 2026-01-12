import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"
import { createFileRoute } from "@tanstack/react-router"
import { GameTitleBar } from "@/routes/games/-components/game-title-bar.tsx"
import { type GamesTableRow, getGameLoaderData, insertGameResult, updateGameStats } from "@/utils/db.ts"
import { get, update } from "idb-keyval"
import { getTodayString } from "@/utils/date.ts"

export const gameId = "wordle"

export const Route = createFileRoute(`/games/${gameId}`)({
  loader: async () => {
    return await getGameLoaderData(gameId)
  },
  component: RouteComponent,
})

function RouteComponent() {
  const { game } = Route.useLoaderData()
  const title = game.name

  return (
    <>
      <GameTitleBar title={title} />
      <hr />
      <Wordle game={game} />
    </>
  )
}

// ---- Route-local metadata table ----
type Metadata = {
  guesses: string[]
  currentGuess: string
  completed: boolean
  won: boolean
}

const metadataKey = "game_metadata_wordle"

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

type WordleProps = {
  game: GamesTableRow
}

const Wordle = ({ game }: WordleProps) => {
  const [target] = useState("REACT")
  const [guesses, setGuesses] = useState<string[]>([])
  const [currentGuess, setCurrentGuess] = useState("")
  const [completed, setCompleted] = useState(false)
  const [won, setWon] = useState(false)

  // Load persisted metadata on mount
  useEffect(() => {
    const loadMetadata = async () => {
      const metadata = await getMetadata(game.id)
      if (metadata) {
        setGuesses(metadata.guesses)
        setCurrentGuess(metadata.currentGuess)
        setCompleted(metadata.completed)
        setWon(metadata.won)
      }
    }
    loadMetadata()
  }, [game.id])

  const endGame = async (isWin: boolean, finalGuesses: string[]) => {
    const score = finalGuesses.length
    await insertGameResult(game.id, { win: isWin, score })
    await updateGameStats(game.id, isWin)

    const metadata: Metadata = {
      guesses: finalGuesses,
      currentGuess: "",
      completed: true,
      won: isWin,
    }
    await saveMetadata(game.id, metadata)
    setCompleted(true)
    setWon(isWin)
  }

  const handleKeyPress = async (key: string) => {
    if (completed) return

    if (key === "ENTER") {
      if (currentGuess.length === 5) {
        const newGuesses = [...guesses, currentGuess]
        setGuesses(newGuesses)
        setCurrentGuess("")

        const isWin = currentGuess === target
        const isComplete = isWin || newGuesses.length === 6

        if (isComplete) {
          await endGame(isWin, newGuesses)
        } else {
          const metadata: Metadata = {
            guesses: newGuesses,
            currentGuess: "",
            completed: false,
            won: false,
          }
          await saveMetadata(game.id, metadata)
        }
      }
    } else if (key === "DEL") {
      setCurrentGuess(currentGuess.slice(0, -1))
    } else if (currentGuess.length < 5) {
      setCurrentGuess(currentGuess + key)
    }
  }

  const getLetterStatus = (letter: string, index: number, guess: string) => {
    if (target[index] === letter) return "correct"
    if (target.includes(letter)) return "present"
    return "absent"
  }

  const keyboard = [
    ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
    ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
    ["ENTER", "Z", "X", "C", "V", "B", "N", "M", "DEL"],
  ]

  // ---- Completed view ----
  if (completed) {
    return (
      <div className="mt-8 flex flex-col items-center gap-6">
        <div className="flex flex-col gap-1">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="flex gap-1">
              {[...Array(5)].map((_, j) => {
                const guess = guesses[i] || ""
                const letter = guess[j] || ""
                const status = guesses[i] ? getLetterStatus(letter, j, guess) : ""

                return (
                  <div
                    key={j}
                    className={`flex h-14 w-14 items-center justify-center border-2 text-2xl font-bold ${
                      status === "correct"
                        ? "border-green-600 bg-green-600 text-white"
                        : status === "present"
                          ? "border-yellow-500 bg-yellow-500 text-white"
                          : status === "absent"
                            ? "border-gray-500 bg-gray-500 text-white"
                            : "border-gray-300"
                    }`}
                  >
                    {letter}
                  </div>
                )
              })}
            </div>
          ))}
        </div>

        <div className="text-center">
          <p className="mb-2 text-lg font-semibold">{won ? "You won!" : `The word was ${target}`}</p>
          <button
            onClick={async () => {
              await saveMetadata(game.id, {
                guesses: [],
                currentGuess: "",
                completed: false,
                won: false,
              })
              setGuesses([])
              setCurrentGuess("")
              setCompleted(false)
              setWon(false)
            }}
            className="rounded bg-green-600 px-4 py-2 text-white hover:bg-green-700"
          >
            Play Again
          </button>
        </div>
      </div>
    )
  }

  // ---- Main gameplay view ----
  return (
    <div className="mt-8 flex flex-col items-center gap-6">
      <div className="flex flex-col gap-1">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="flex gap-1">
            {[...Array(5)].map((_, j) => {
              const guess = guesses[i] || (i === guesses.length ? currentGuess : "")
              const letter = guess[j] || ""
              const status = guesses[i] ? getLetterStatus(letter, j, guess) : ""

              return (
                <div
                  key={j}
                  className={`flex h-14 w-14 items-center justify-center border-2 text-2xl font-bold ${
                    status === "correct"
                      ? "border-green-600 bg-green-600 text-white"
                      : status === "present"
                        ? "border-yellow-500 bg-yellow-500 text-white"
                        : status === "absent"
                          ? "border-gray-500 bg-gray-500 text-white"
                          : letter
                            ? "border-gray-400"
                            : "border-gray-300"
                  }`}
                >
                  {letter}
                </div>
              )
            })}
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-1">
        {keyboard.map((row, i) => (
          <div key={i} className="flex justify-center gap-1">
            {row.map((key) => (
              <Button
                key={key}
                onClick={() => handleKeyPress(key)}
                className={`${key === "ENTER" || key === "DEL" ? "px-3" : "w-10"} h-14 rounded text-sm font-semibold`}
              >
                {key}
              </Button>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
