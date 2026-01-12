import React from "react"
import { createFileRoute, Link } from "@tanstack/react-router"
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { GAMES_DB, type GamesTableRow } from "@/utils/db.ts" // provides: get, set, update, del, keys
import { Sparkles, Trophy, Brain, Zap, Users, TrendingUp } from "lucide-react"

export const Route = createFileRoute("/")({
  component: Home,
})

// gamesTs          → lookup table
// game_results   → per-game per-day rows (truth)
// game_stats     → cached totals & streaks

function Home() {
  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 py-12">
        {/* Hero Section */}
        <div className="mb-16 text-center">
          <div className="mb-6 flex items-center justify-center gap-2">
            <Sparkles className="h-8 w-8 text-yellow-500" />
            <Badge variant="secondary" className="text-sm font-medium">
              Daily Brain Training
            </Badge>
          </div>
          <h1 className="mb-6 text-6xl font-bold">The Daily Game</h1>
          <p className="text-muted-foreground mx-auto mb-8 max-w-3xl text-xl">
            Sharpen your mind with fresh daily puzzles! Challenge yourself with Wordle, Connections, Spelling Bee, and
            more. Track your progress, build streaks, and join thousands of players in the ultimate brain training
            experience.
          </p>
          <div className="flex flex-col gap-4 sm:flex-row sm:justify-center">
            <Link to="/games">
              <Button size="lg" className="text-md px-8 py-3">
                <Zap className="mr-2 h-5 w-5" />
                Start Playing
              </Button>
            </Link>
            <Link to="/stats">
              <Button variant="outline" size="lg" className="text-md px-8 py-3">
                <TrendingUp className="mr-2 h-5 w-5" />
                View Stats
              </Button>
            </Link>
          </div>
        </div>

        {/* Features Section */}
        <div className="mb-16 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="text-center">
            <div className="mb-4 flex justify-center">
              <div className="rounded-full bg-blue-100 p-3 dark:bg-blue-900">
                <Brain className="h-8 w-8 text-blue-600 dark:text-blue-300" />
              </div>
            </div>
            <h3 className="mb-2 text-lg font-semibold">Train Your Brain</h3>
            <p className="text-muted-foreground">
              Keep your mind sharp with diverse puzzles that challenge different cognitive skills
            </p>
          </div>
          <div className="text-center">
            <div className="mb-4 flex justify-center">
              <div className="rounded-full bg-green-100 p-3 dark:bg-green-900">
                <Trophy className="h-8 w-8 text-green-600 dark:text-green-300" />
              </div>
            </div>
            <h3 className="mb-2 text-lg font-semibold">Build Streaks</h3>
            <p className="text-muted-foreground">
              Maintain daily streaks and track your improvement over time with detailed statistics
            </p>
          </div>
          <div className="text-center">
            <div className="mb-4 flex justify-center">
              <div className="rounded-full bg-purple-100 p-3 dark:bg-purple-900">
                <Users className="h-8 w-8 text-purple-600 dark:text-purple-300" />
              </div>
            </div>
            <h3 className="mb-2 text-lg font-semibold">Join the Community</h3>
            <p className="text-muted-foreground">Connect with puzzle enthusiasts and share your daily achievements</p>
          </div>
        </div>

        {/* Games Section */}
        <div className="mb-16">
          <div className="mb-8 text-center">
            <h2 className="mb-4 text-3xl font-bold">Today's Challenges</h2>
            <p className="text-muted-foreground mx-auto max-w-2xl">
              Fresh puzzles await you every day. Complete all challenges to maximize your brain training!
            </p>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Object.values(GAMES_DB).map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        </div>

        {/* CTA Section */}
        <div className="text-center">
          <div className="bg-card rounded-xl p-8 shadow-lg">
            <div className="mb-4 flex items-center justify-center gap-2">
              <Badge variant="secondary" className="text-sm font-medium">
                ⏰ New Daily Challenges
              </Badge>
            </div>
            <h3 className="mb-4 text-2xl font-bold">Ready for Today's Challenge?</h3>
            <p className="text-muted-foreground mb-6">New games refresh every midnight. Don't break your streak!</p>
            <Link to="/games">
              <Button size="lg" className="px-8 py-3">
                Play Now →
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

interface GameCardProps {
  game: GamesTableRow
}

const GameCard: React.FC<GameCardProps> = ({ game }) => {
  const getGamePath = (code: string) => {
    switch (code) {
      case "wordle":
        return "/games/wordle"
      case "connections":
        return "/games/connections"
      case "spelling-bee":
        return "/games/spelling-bee"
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
      <Card className="group hover:border-primary/20 relative cursor-pointer overflow-hidden border-2 transition-all duration-300 hover:scale-105 hover:shadow-xl">
        <div className="bg-primary/10 absolute top-0 right-0 h-20 w-20 rounded-bl-full" />
        <CardHeader>
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-2xl">{getGameIcon(game.code)}</span>
              <CardTitle className="text-xl font-bold">{game.name}</CardTitle>
            </div>
            <Badge variant="secondary" className={`text-xs font-medium ${getDifficultyColor(game.code)}`}>
              Daily
            </Badge>
          </div>
          <CardDescription className="line-clamp-2 text-sm leading-relaxed">{game.description}</CardDescription>
        </CardHeader>
        <CardFooter className="pt-0">
          <CardAction className="group-hover:bg-primary group-hover:text-primary-foreground w-full font-medium transition-all duration-200">
            <span className="flex items-center justify-center gap-2">
              Play Now
              <Zap className="h-4 w-4 opacity-0 transition-opacity group-hover:opacity-100" />
            </span>
          </CardAction>
        </CardFooter>
      </Card>
    </Link>
  )
}
