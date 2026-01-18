import { getTodayISOString } from "@/utils/date.ts"
import { Link } from "@tanstack/react-router"
import { Button } from "@/components/ui/button.tsx"
import { ArrowLeftIcon } from "lucide-react"

export const GameTitleBar = ({ title = "N/A", date = getTodayISOString() }) => {
  return (
    <section className={"px-8 pt-14 pb-10"}>
      <div className={"flex flex-wrap items-center justify-between gap-4"}>
        <h1 className={"flex flex-wrap items-end gap-2 sm:gap-4"}>
          <strong className={"text-4xl font-bold"}>{title}</strong>
          <span className={"text-2xl"}>{date}</span>
        </h1>
        <Link to="/games">
          <Button variant={"secondary"} className={"flex items-center"}>
            <ArrowLeftIcon className={"mr-2 h-6 w-6 shrink-0"} />
            <span>Go back</span>
          </Button>
        </Link>
      </div>
    </section>
  )
}
