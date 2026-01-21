import { Separator } from "@/components/ui/separator"
import { GameTitleBar } from "@/routes/games/-components/game-title-bar"
import { getTodayISOString, type ISODate } from "@/utils/date"
import type { ErrorComponentProps } from "@tanstack/react-router"

export type GameErrorComponentProps = {
  error: ErrorComponentProps["error"]
  title: string
  date?: ISODate
}

export function RouteErrorComponent({ error, title, date = getTodayISOString() }: GameErrorComponentProps) {
  return (
    <>
      <GameTitleBar title={title} date={date} />
      <Separator />
      <div className="flex min-h-[80vh] items-center justify-center p-4">
        <div className="mt-8 w-full max-w-md space-y-8">
          <p>Something went wrong</p>
          <p>{error.message}</p>
        </div>
      </div>
    </>
  )
}
