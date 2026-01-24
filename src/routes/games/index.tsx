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

          <div className="grid auto-rows-fr grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {data.map(({ game, stats }) => {
              const isPlayedToday = stats?.lastPlayedDate ? stats.lastPlayedDate === getTodayISOString() : false

              return (
                <Link key={game.id} to={game.path}>
                  <Card className="group h-full">
                    <CardHeader className="flex-1">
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
                    <CardFooter className="mt-auto">
                      <CardAction>
                        {isPlayedToday ? (
                          <span className="flex items-center justify-center gap-2">
                            Played Today
                            <CheckCircleIcon className="size-4 opacity-50 transition-all ease-out group-hover:scale-90 group-hover:opacity-100" />
                          </span>
                        ) : (
                          <span className="flex items-center justify-center gap-2">
                            Play Now
                            <Zap className="size-4 opacity-50 transition-all ease-out group-hover:scale-90 group-hover:opacity-100" />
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
