// import type { Route as RouteType } from "@tanstack/react-router"
import { Badge } from "@/components/ui/badge"
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card.tsx"
import { GAMES_DB, GAMES_DB_BY_CODE, type GamesTableRow, getTodayResult } from "@/utils/db.ts"
import { createFileRoute, Link } from "@tanstack/react-router"
import { CheckCircle, Play, Trophy } from "lucide-react"
import React, { useEffect, useState } from "react"

export const Route = createFileRoute("/games/index-old")({
  // loader: () => {
  //   const routes = Route.parentRoute.children as unknown as RouteType[]
  //   if (!Array.isArray(routes)) { return [] }
  //   const gamePaths = routes
  //     .map((child) => child.fullPath)
  //     .filter((path) => path.includes("/games/") && path !== "/games/")
  //   return gamePaths
  // },
  component: RouteComponent,
})

function RouteComponent() {
  // const data = Route.useLoaderData()
  // console.log({ data })

  const [completed, setCompleted] = useState(0)
  const [loading, setLoading] = useState(true)
  const gamesLength = Object.keys(GAMES_DB_BY_CODE).length
  const progressPercentage = (completed / gamesLength) * 100

  useEffect(() => {
    const loadTodayProgress = async () => {
      try {
        let completedCount = 0
        const games = Object.values(GAMES_DB)

        // Check each game for today's result
        for (const game of games) {
          const todayResult = await getTodayResult(game.id)
          if (todayResult && todayResult.completed) {
            completedCount++
          }
        }

        setCompleted(completedCount)
      } catch (error) {
        console.error("Error loading today's progress:", error)
      } finally {
        setLoading(false)
      }
    }

    loadTodayProgress()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen">
        <div className="container mx-auto px-4 py-12">
          <div className="text-center">
            <div className="text-lg">Loading today's progress...</div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 py-12">
        {/* Header with progress */}
        <div className="mb-8">
          <div className="mb-6 text-center">
            <h1 className="mb-4 text-4xl font-bold">Daily Games</h1>
            <p className="text-muted-foreground text-lg">Track your daily progress and complete all challenges</p>
          </div>

          {/* Progress Card */}
          <div className="bg-card rounded-xl p-6 shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Trophy className="h-6 w-6 text-yellow-500" />
                <div>
                  <h2 className="text-xl font-semibold">Today's Progress</h2>
                  <p className="text-muted-foreground">
                    {completed} of {gamesLength} games completed
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-2xl font-bold">{progressPercentage.toFixed(0)}%</span>
              </div>
            </div>
            <div className="bg-muted h-3 w-full overflow-hidden rounded-full">
              <div
                className="bg-primary h-full transition-all duration-500 ease-out"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>
        </div>

        {/* Games Grid */}
        <GameCardList />

        {/* Custom Games */}
        <div className="grid">
          <GameCard
            game={{
              id: 4,
              code: "hangman",
              name: "Hangman",
              description: "Guess the word before you run out of lives",
            }}
            isCompleted={false}
          />
          <GameCard
            game={{
              id: 5,
              code: "scramble",
              name: "Scramble",
              description: "Scramble the letters to form word",
            }}
            isCompleted={false}
          />
        </div>

        {/* {data.map((path) => (
          <div key={path}>
            <Link to={path}>{path}</Link>
          </div>
        ))} */}
      </div>
    </div>
  )
}

// Consolidate today's progress fetching into the RouteComponent and pass
// the data down to GameCardList to avoid duplicate IDB calls on every mount.
const GameCardList: React.FC = () => {
  const [gameCompletions, setGameCompletions] = useState<Record<number, boolean>>({})

  useEffect(() => {
    const loadCompletions = async () => {
      const completions: Record<number, boolean> = {}
      const games = Object.values(GAMES_DB)

      for (const game of games) {
        const todayResult = await getTodayResult(game.id)
        completions[game.id] = todayResult?.completed || false
      }

      setGameCompletions(completions)
    }

    loadCompletions()
  }, [])

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {Object.values(GAMES_DB).map((game) => (
        <GameCard key={game.id} game={game} isCompleted={gameCompletions[game.id]} />
      ))}
    </div>
  )
}

interface GameCardProps {
  game: GamesTableRow
  isCompleted?: boolean
}

const GameCard: React.FC<GameCardProps> = ({ game, isCompleted = false }) => {
  const getGamePath = (code: string) => {
    switch (code) {
      case "wordle":
        return "/games/wordle"
      case "connections":
        return "/games/connections"
      case "spelling-bee":
        return "/games/spelling-bee"
      case "hangman":
        return "/games/hangman"
      case "scramble":
        return "/games/scramble"
      default:
        return "/games"
    }
  }

  const getGameIcon = (code: string) => {
    switch (code) {
      case "wordle":
        return "🎯"
      case "connections":
        return "🔗"
      case "spelling-bee":
        return "🐝"
      default:
        return "🎮"
    }
  }

  const getDifficultyColor = (code: string) => {
    switch (code) {
      case "wordle":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
      case "connections":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
      case "spelling-bee":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200"
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200"
    }
  }

  return (
    <Link to={getGamePath(game.code)}>
      <Card
        className={`group hover:border-primary/20 relative cursor-pointer overflow-hidden border-2 transition-all duration-300 hover:scale-105 hover:shadow-xl ${
          isCompleted ? "border-green-500 bg-green-50/50 dark:bg-green-950/20" : ""
        }`}
      >
        {/* Completion Badge */}
        {isCompleted && (
          <div className="absolute top-3 right-3 z-10">
            <Badge variant="secondary" className="border-green-600 bg-green-500 text-white">
              <CheckCircle className="mr-1 h-3 w-3" />
              Completed
            </Badge>
          </div>
        )}

        <div
          className={`absolute top-0 right-0 h-20 w-20 rounded-bl-full ${
            isCompleted ? "bg-green-500/20" : "bg-primary/10"
          }`}
        />

        <CardHeader>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className={`text-3xl ${isCompleted ? "opacity-75" : ""}`}>{getGameIcon(game.code)}</span>
              <div>
                <CardTitle className={`text-xl font-bold ${isCompleted ? "text-green-700 dark:text-green-300" : ""}`}>
                  {game.name}
                </CardTitle>
                <Badge variant="secondary" className={`mt-1 text-xs font-medium ${getDifficultyColor(game.code)}`}>
                  Daily Challenge
                </Badge>
              </div>
            </div>
          </div>
          <CardDescription
            className={`line-clamp-2 text-sm leading-relaxed ${isCompleted ? "text-green-600 dark:text-green-400" : ""}`}
          >
            {game.description}
          </CardDescription>
        </CardHeader>
        <CardFooter className="pt-0">
          <CardAction
            className={`group-hover:bg-primary group-hover:text-primary-foreground w-full font-medium transition-all duration-200 ${
              isCompleted
                ? "bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-800 dark:text-green-100 dark:hover:bg-green-700"
                : ""
            }`}
          >
            <span className="flex items-center justify-center gap-2">
              {isCompleted ? (
                <>
                  <CheckCircle className="h-4 w-4" />
                  Play Again
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Play Now
                </>
              )}
            </span>
          </CardAction>
        </CardFooter>
      </Card>
    </Link>
  )
}
