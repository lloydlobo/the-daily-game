import { Badge } from "@/components/ui/badge"
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { games } from "@/games/registry"
import { readStats } from "@/games/stats/store"
import type { Stats } from "@/games/stats/types"
import { getTodayISOString } from "@/utils/date"
import { createFileRoute, Link } from "@tanstack/react-router"
import { CheckCircleIcon, Zap } from "lucide-react"

export const Route = createFileRoute("/games/")({
  loader: () => Promise.all(games.map(async (game) => ({ game, stats: await readStats<Stats>(game.id) }))),
  component: RouteComponent,
})

function RouteComponent() {
  const data = Route.useLoaderData()

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="space-y-12">
          <div className="text-center">
            <h1 className="mb-6 text-3xl font-bold md:text-6xl">Games</h1>
            <p className="text-muted-foreground mx-auto mb-8 max-w-2xl text-base md:text-lg">
              Track your daily progress and complete all challenges
            </p>
          </div>

          <Separator />

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {data.map(({ game, stats }) => {
              const isPlayedToday = stats?.lastPlayedDate ? stats.lastPlayedDate === getTodayISOString() : false

              return (
                <Link key={game.id} to={game.path}>
                  <Card className="group">
                    <CardHeader>
                      <div className="mb-3 flex items-center justify-between">
                        <CardTitle>{game.name}</CardTitle>
                        {game.isDaily && (
                          <Badge variant={isPlayedToday ? "default" : "secondary"} className={`text-xs font-medium`}>
                            Daily
                          </Badge>
                        )}
                      </div>
                      <CardDescription className="line-clamp-2 leading-relaxed">{game.description}</CardDescription>
                    </CardHeader>
                    <CardFooter>
                      <CardAction>
                        {isPlayedToday ? (
                          <span className="flex items-center justify-center gap-2">
                            Played Today
                            <CheckCircleIcon className="text-chart-1 size-4 transition-opacity ease-out" />
                          </span>
                        ) : (
                          <span className="flex items-center justify-center gap-2">
                            Play Now
                            <Zap className="size-4 opacity-0 transition-opacity ease-out group-hover:opacity-100" />
                          </span>
                        )}
                      </CardAction>
                    </CardFooter>
                  </Card>
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
