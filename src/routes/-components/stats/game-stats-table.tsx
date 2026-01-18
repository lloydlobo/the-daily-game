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
import type { Game } from "@/games/registry"
import type { Stats } from "@/games/stats/types"
import { winRate, type OverallStats } from "@/routes/stats"
import { Brain } from "lucide-react"

type GameStatsTableProps = {
  data: { game: Game; stats: Stats | null }[]
  overall: OverallStats
}

export function GameStatsTable({ data, overall }: GameStatsTableProps) {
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
                  {stats ? `${winRate(stats.gamesWon, stats.gamesPlayed).toFixed(1)}%` : "-"}
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell>Total</TableCell>
            <TableCell>{overall.played}</TableCell>
            <TableCell>{overall.wins}</TableCell>
            <TableCell>{overall.currentStreak}</TableCell>
            <TableCell>{overall.maxStreak}</TableCell>
            <TableCell className="text-right">{overall.winRate.toFixed(1)}%</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </section>
  )
}
