import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { games, type Game } from "@/games/registry"
import { readStats } from "@/games/stats/store"
import type { Stats } from "@/games/stats/types"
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
  const overallStats = calculateOverallStats(loaderData)
  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="space-y-12">
          <HeroSection />
          <StatsSummarySection overallStats={overallStats} />
          <StatsTableSection data={loaderData} overallStats={overallStats} />
        </div>
      </div>
    </div>
  )
}

function HeroSection() {
  return (
    <div className="text-center">
      <h1 className="mb-6 text-6xl font-bold">Statistics</h1>
      <p className="text-muted-foreground mx-auto mb-8 max-w-3xl text-xl">
        Track your progress and performance across all daily games
      </p>
    </div>
  )
}

function StatsSummarySection({ overallStats }: { overallStats: OverallStats }) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Games Played</CardTitle>
            <Trophy className="text-muted-foreground size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <output className="text-2xl font-bold">{overallStats.totalGamesPlayed}</output>
          <p className="text-muted-foreground text-xs">Total attempts</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Win Rate</CardTitle>
            <Target className="text-muted-foreground size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <output className="text-2xl font-bold">{overallStats.overallWinRate.toFixed(1)} %</output>
          <p className="text-muted-foreground text-xs">
            {overallStats.totalWins} wins out of {overallStats.totalGamesPlayed}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Current Streak</CardTitle>
            <Calendar className="text-muted-foreground size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <output className="text-2xl font-bold">{overallStats.currentStreak}</output>
          <p className="text-muted-foreground text-xs">Active</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Best Streak</CardTitle>
            <Zap className="text-muted-foreground size-4" />
          </div>
        </CardHeader>
        <CardContent>
          <output className="text-2xl font-bold">{overallStats.maxStreak}</output>
          <p className="text-muted-foreground text-xs">Days of consecutive wins</p>
        </CardContent>
      </Card>
    </div>
  )
}

function StatsTableSection({ data, overallStats }: { data: LoaderData; overallStats: OverallStats }) {
  return (
    <section className="space-y-6">
      <div className="flex items-center gap-2">
        <Brain className="text-accent size-6" />
        <h2 className="text-2xl font-semibold">Game Performance</h2>
      </div>
      <Table>
        <TableCaption>A list of your game accomplishments.</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[100px]">Game</TableHead>
            <TableHead>Played</TableHead>
            <TableHead>Wins</TableHead>
            <TableHead>Current Streak</TableHead>
            <TableHead>Best Streak</TableHead>
            <TableHead className="text-right">Win Rate</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map(({ game, stats }) => {
            return (
              <TableRow key={game.id}>
                <TableCell className="font-medium">{game.name}</TableCell>
                <TableCell>{stats?.gamesPlayed ?? "N/A"}</TableCell>
                <TableCell>{stats?.gamesWon ?? "N/A"}</TableCell>
                <TableCell>{stats?.currentStreak ?? "N/A"}</TableCell>
                <TableCell>{stats?.maxStreak ?? "N/A"}</TableCell>
                <TableCell className="text-right">
                  {stats ? `${((stats.gamesWon / stats.gamesPlayed) * 100).toFixed(1)}%` : "N/A"}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell>Total</TableCell>
            <TableCell>{overallStats.totalGamesPlayed}</TableCell>
            <TableCell>{overallStats.totalWins}</TableCell>
            <TableCell>{overallStats.currentStreak}</TableCell>
            <TableCell>{overallStats.maxStreak}</TableCell>
            <TableCell className="text-right">{overallStats.overallWinRate.toFixed(1)}%</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </section>
  )
}

function calculateWinRate(wins: number, played: number): number {
  return played > 0 ? (wins / played) * 100.0 : 0.0
}

type OverallStats = {
  totalGamesPlayed: number
  totalWins: number
  overallWinRate: number
  maxStreak: number
  currentStreak: number
}

function calculateOverallStats(data: LoaderData): OverallStats {
  const overallStats = data.reduce<OverallStats>(
    (acc, { stats }) => {
      if (!stats) return acc
      const ret: OverallStats = {
        totalGamesPlayed: acc.totalGamesPlayed + stats.gamesPlayed,
        totalWins: acc.totalWins + stats.gamesWon,
        maxStreak: Math.max(acc.maxStreak, stats.maxStreak),
        currentStreak: Math.max(acc.currentStreak, stats.currentStreak),
        overallWinRate: 0, // calculate later
      }
      return ret
    },
    { totalGamesPlayed: 0, totalWins: 0, overallWinRate: 0, maxStreak: 0, currentStreak: 0 }
  )
  return {
    ...overallStats,
    overallWinRate: calculateWinRate(overallStats.totalWins, overallStats.totalGamesPlayed),
  }
}
