import { StrictMode } from "react"
import { createRootRoute, Link, Outlet } from "@tanstack/react-router"
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools"
import { ThemeProvider } from "@/components/theme-provider"
import { Navigation } from "@/components/navigation.tsx"

export const Route = createRootRoute({
  beforeLoad: async () => {},
  component: RootComponent,
  notFoundComponent: () => {
    return (
      <div>
        <p>This is the notFoundComponent configured on root route</p>
        <Link to="/">Start Over</Link>
      </div>
    )
  },
})

function RootComponent() {
  return (
    <StrictMode>
      <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
        <Navigation />
        <hr />
        <Outlet />
      </ThemeProvider>

      {/* Start rendering router matches */}
      <TanStackRouterDevtools position="bottom-right" />
    </StrictMode>
  )
}
