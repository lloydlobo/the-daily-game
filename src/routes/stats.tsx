import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { games, type Game } from "@/games/registry"
import { readStats } from "@/games/stats/store"
import type { Stats } from "@/games/stats/types"
import { GameStatsTable } from "@/routes/-components/stats/game-stats-table"
import { StatCard } from "@/routes/-components/stats/stat-card"
import { createFileRoute } from "@tanstack/react-router"
import { Brain, Calendar, Target, Trophy, Zap } from "lucide-react"

type GameStatsData = { game: Game; stats: Stats | null }
type LoaderData = GameStatsData[]

export const Route = createFileRoute("/stats")({
  component: RouteComponent,
  loader: (): Promise<LoaderData> =>
    Promise.all(
      games.map(async (game) => ({
        game,
        stats: await readStats<Stats>(game.id),
      }))
    ),
})

function RouteComponent() {
  const loaderData = Route.useLoaderData()
  const overallStats = computeOverall(loaderData)

  if (overallStats.played <= 0) {
    return (
      <div className="flex flex-col items-center gap-2 space-y-2 py-12 text-center">
        <Brain className="text-muted-foreground size-16" />
        <h3 className="text-xl font-semibold">No games played yet!</h3>
        <p className="text-muted-foreground">Start playing daily games to see your statistics here.</p>
        <Badge variant="secondary" className="text-sm">
          Play your first game to begin tracking
        </Badge>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="space-y-12">
          <div className="text-center">
            <h1 className="mb-6 text-3xl font-bold md:text-6xl">Statistics</h1>
            <p className="text-muted-foreground mx-auto mb-8 max-w-2xl text-base md:text-lg">
              Track your progress and performance across all daily games
            </p>
          </div>

          <Separator />

          {/* prettier-ignore */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            <StatCard title="Games Played" value={overallStats.played} subtitle="Total attempts" icon={<Trophy className="text-muted-foreground size-4" />} />
            <StatCard title="Win Rate" value={overallStats.winRate.toFixed(1)} subtitle={`${overallStats.wins} wins out of ${overallStats.played}`} icon={<Target className="text-muted-foreground size-4" />} />
            <StatCard title="Current Streak" value={overallStats.currentStreak} subtitle="Active" icon={<Calendar className="text-muted-foreground size-4" />} />
            <StatCard title="Best Streak" value={overallStats.maxStreak} subtitle="Days of consecutive wins" icon={<Zap className="text-muted-foreground size-4" />} />
          </div>

          <GameStatsTable data={loaderData} overall={overallStats} />
        </div>
      </div>
    </div>
  )
}

type OverallStatsBase = {
  played: number
  wins: number
  currentStreak: number
  maxStreak: number
}

export type OverallStats = OverallStatsBase & {
  winRate: number
}

function computeOverall(data: GameStatsData[]): OverallStats {
  const stats = data.reduce<OverallStatsBase>(
    (acc, { stats }) => {
      if (!stats) return acc
      return {
        played: acc.played + stats.gamesPlayed,
        wins: acc.wins + stats.gamesWon,
        maxStreak: Math.max(acc.maxStreak, stats.maxStreak),
        currentStreak: Math.max(acc.currentStreak, stats.currentStreak),
      }
    },
    { played: 0, wins: 0, maxStreak: 0, currentStreak: 0 }
  )
  return {
    ...stats,
    winRate: winRate(stats.wins, stats.played),
  }
}

export function winRate(wins: number, played: number): number {
  return played > 0 ? (wins / played) * 100.0 : 0.0
}
