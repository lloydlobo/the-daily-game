import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { createFileRoute, Link } from "@tanstack/react-router"
import { Brain, Sparkles, TrendingUp, Trophy, Zap } from "lucide-react"

export const Route = createFileRoute("/")({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 py-12">
        <HeroSection />
        <FeaturesSection />
        <CTASection />
      </div>
    </div>
  )
}

function HeroSection() {
  return (
    <div className="mb-12 text-center md:mb-16">
      <div className="mb-6 flex items-center justify-center gap-2">
        <Sparkles className="h-8 w-8 text-yellow-500" />
        <Badge variant="secondary" className="text-sm font-medium">
          Daily Brain Training
        </Badge>
      </div>
      <h1 className="mb-6 text-3xl font-bold md:text-6xl">The Daily Game</h1>
      <p className="text-muted-foreground mx-auto mb-8 max-w-2xl text-base md:text-lg">
        Sharpen your mind with fresh daily puzzles! Challenge yourself with Wordle, Scramble, Hangman, and more. Track
        your progress and build streaks in the ultimate brain training experience.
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
  )
}

function FeaturesSection() {
  return (
    <div className="mb-12 grid grid-cols-1 gap-6 md:mb-16 md:grid-cols-3">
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
            <Sparkles className="h-8 w-8 text-purple-600 dark:text-purple-300" />
          </div>
        </div>
        <h3 className="mb-2 text-lg font-semibold">Fresh Every Day</h3>
        <p className="text-muted-foreground">
          Enjoy new puzzles and challenges daily, keeping the experience exciting and unpredictable
        </p>
      </div>
    </div>
  )
}

function CTASection() {
  return (
    <div className="text-center">
      <div className="bg-card rounded-xl p-6 shadow-lg md:p-8">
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
  )
}
