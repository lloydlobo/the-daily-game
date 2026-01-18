import { Badge } from "@/components/ui/badge"
import { Card, CardAction, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { games } from "@/games/registry"
import { createFileRoute, Link } from "@tanstack/react-router"
import { Zap } from "lucide-react"

export const Route = createFileRoute("/games/")({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <div className="space-y-8">
          <div className="text-center">
            <h1 className="text-4xl font-bold">Games</h1>
            <p className="text-muted-foreground text-lg">Track your daily progress and complete all challenges</p>
          </div>

          {/* GameCardList */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {games.map((game) => (
              // GameCard
              <Link key={game.id} to={game.path}>
                <Card className="group">
                  <CardHeader>
                    <div className="mb-3 flex items-center justify-between">
                      <CardTitle>{game.name}</CardTitle>
                      {game.isDaily ? (
                        <Badge variant="secondary" className={`text-xs font-medium`}>
                          Daily
                        </Badge>
                      ) : null}
                    </div>
                    <CardDescription className="line-clamp-2 leading-relaxed">{game.description}</CardDescription>
                  </CardHeader>
                  <CardFooter>
                    <CardAction>
                      <span className="flex items-center justify-center gap-2">
                        Play Now
                        <Zap className="size-4 opacity-0 transition-opacity ease-out group-hover:opacity-100" />
                      </span>
                    </CardAction>
                  </CardFooter>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
