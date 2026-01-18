import { createFileRoute } from "@tanstack/react-router"
import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { GAMES_DB, type GameStatsTable, getGameResults, getGameStats } from "@/utils/db.ts"
import { Brain, Calendar, Target, Trophy, Zap } from "lucide-react"

// TODO: Data fetching • Correct usage of mount effect. •	Consider TanStack Query for better caching.

export const Route = createFileRoute("/stats-old")({
  component: RouteComponent,
})

interface OverallStats {
  totalGamesPlayed: number
  totalWins: number
  overallWinRate: number
  maxStreak: number
  currentStreak: number
  daysPlayed: number
}

interface GameStat {
  game: (typeof GAMES_DB)[keyof typeof GAMES_DB]
  stats: NonNullable<GameStatsTable[keyof GameStatsTable]>
  winRate: number
}

function RouteComponent() {
  const [overallStats, setOverallStats] = useState<OverallStats | null>(null)
  const [gameStats, setGameStats] = useState<GameStat[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadStats = async () => {
      try {
        const statsData = await getGameStats()
        const resultsData = await getGameResults()

        if (!statsData) {
          setLoading(false)
          return
        }

        // Calculate overall stats
        const statsArray = Object.values(statsData)
        const totalGamesPlayed = statsArray.reduce((sum, stat) => sum + stat.played, 0)
        const totalWins = statsArray.reduce((sum, stat) => sum + stat.wins, 0)
        const maxStreak = Math.max(...statsArray.map((stat) => stat.maxStreak), 0)
        const currentStreak = Math.max(...statsArray.map((stat) => stat.currentStreak), 0)

        // Calculate unique days played from results
        let daysPlayed = 0
        if (resultsData) {
          const uniqueDates = new Set(Object.values(resultsData).map((result) => result.date))
          daysPlayed = uniqueDates.size
        }

        setOverallStats({
          totalGamesPlayed,
          totalWins,
          overallWinRate: totalGamesPlayed > 0 ? (totalWins / totalGamesPlayed) * 100 : 0,
          maxStreak,
          currentStreak,
          daysPlayed,
        })

        // Calculate per-game stats
        const gameStatData: GameStat[] = Object.values(GAMES_DB).map((game) => {
          const stat = statsData[game.id]
          if (!stat) {
            return {
              game,
              stats: { gameId: game.id, played: 0, wins: 0, currentStreak: 0, maxStreak: 0 },
              winRate: 0,
            }
          }
          return {
            game,
            stats: stat,
            winRate: stat.played > 0 ? (stat.wins / stat.played) * 100 : 0,
          }
        })

        setGameStats(gameStatData)
      } catch (error) {
        console.error("Error loading stats:", error)
      } finally {
        setLoading(false)
      }
    }

    loadStats()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen">
        <div className="container mx-auto px-4 py-12">
          <div className="text-center">
            <div className="text-lg">Loading stats...</div>
          </div>
        </div>
      </div>
    )
  }

  const getWinRateColor = (winRate: number) => {
    if (winRate >= 75) return "text-green-600 dark:text-green-400"
    if (winRate >= 50) return "text-yellow-600 dark:text-yellow-400"
    return "text-red-600 dark:text-red-400"
  }

  const getStreakBadge = (currentStreak: number) => {
    if (currentStreak >= 7)
      return { text: "🔥 On Fire!", color: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200" }
    if (currentStreak >= 3)
      return { text: "⚡ Hot Streak!", color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200" }
    if (currentStreak >= 1)
      return { text: "📈 Active", color: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200" }
    return { text: "❄️ Cold", color: "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200" }
  }

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 py-12">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="mb-4 text-4xl font-bold">Your Stats</h1>
          <p className="text-muted-foreground text-lg">Track your progress and performance across all daily games</p>
        </div>

        {/* Overall Stats Grid */}
        <div className="mb-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Games Played</CardTitle>
              <Trophy className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{overallStats?.totalGamesPlayed || 0}</div>
              <p className="text-muted-foreground text-xs">Total attempts</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Win Rate</CardTitle>
              <Target className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${getWinRateColor(overallStats?.overallWinRate || 0)}`}>
                {overallStats?.overallWinRate.toFixed(1) || 0}%
              </div>
              <p className="text-muted-foreground text-xs">
                {overallStats?.totalWins || 0} wins out of {overallStats?.totalGamesPlayed || 0}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Current Streak</CardTitle>
              <Zap className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{overallStats?.currentStreak || 0}</div>
              <Badge
                variant="secondary"
                className={`mt-1 text-xs ${getStreakBadge(overallStats?.currentStreak || 0).color}`}
              >
                {getStreakBadge(overallStats?.currentStreak || 0).text}
              </Badge>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Days Active</CardTitle>
              <Calendar className="text-muted-foreground h-4 w-4" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{overallStats?.daysPlayed || 0}</div>
              <p className="text-muted-foreground text-xs">Days with games played</p>
            </CardContent>
          </Card>
        </div>

        {/* Per-Game Stats */}
        <div className="mb-8">
          <div className="mb-6 flex items-center gap-2">
            <Brain className="h-6 w-6 text-blue-600" />
            <h2 className="text-2xl font-bold">Game Performance</h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {gameStats.map(({ game, stats, winRate }) => {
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

              return (
                <Card key={game.id} className="relative overflow-hidden">
                  <div className="bg-primary/10 absolute top-0 right-0 h-16 w-16 rounded-bl-full" />
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{getGameIcon(game.code)}</span>
                        <div>
                          <CardTitle className="text-lg">{game.name}</CardTitle>
                          <CardDescription className="text-xs">{game.description}</CardDescription>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-muted-foreground text-sm">Played</p>
                        <p className="text-lg font-semibold">{stats.played}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-sm">Won</p>
                        <p className="text-lg font-semibold">{stats.wins}</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground text-sm">Win Rate</span>
                        <span className={`text-sm font-medium ${getWinRateColor(winRate)}`}>{winRate.toFixed(1)}%</span>
                      </div>
                      <div className="bg-muted h-2 w-full overflow-hidden rounded-full">
                        <div
                          className={`h-full transition-all duration-500 ${
                            winRate >= 75 ? "bg-green-500" : winRate >= 50 ? "bg-yellow-500" : "bg-red-500"
                          }`}
                          style={{ width: `${winRate}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 pt-2">
                      <div>
                        <p className="text-muted-foreground text-xs">Current Streak</p>
                        <p className="font-medium">{stats.currentStreak}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs">Best Streak</p>
                        <p className="font-medium">{stats.maxStreak}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>

        {/* No Stats Message */}
        {overallStats?.totalGamesPlayed === 0 && (
          <div className="py-12 text-center">
            <Brain className="text-muted-foreground mx-auto mb-4 h-16 w-16" />
            <h3 className="mb-2 text-xl font-semibold">No games played yet!</h3>
            <p className="text-muted-foreground mb-4">Start playing daily games to see your statistics here.</p>
            <Badge variant="secondary" className="text-sm">
              Play your first game to begin tracking
            </Badge>
          </div>
        )}
      </div>
    </div>
  )
}
