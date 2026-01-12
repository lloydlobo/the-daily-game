import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu.tsx"
import { ModeToggle } from "@/components/mode-toggle.tsx"
import { Link } from "@tanstack/react-router"

export function Navigation() {
  return (
    <header className={"flex items-center justify-between"}>
      <NavigationMenu className={"py-2"}>
        <NavigationMenuList className="flex-wrap">
          <NavigationMenuItemList />
        </NavigationMenuList>
      </NavigationMenu>
      <div className={"mr-3"}>
        <ModeToggle />
      </div>
    </header>
  )
}

function NavigationMenuItemList() {
  const links = [
    { to: "/", title: "Home" },
    { to: "/games", title: "Games" },
    { to: "/stats", title: "Stats" },
  ]
  return links.map((link) => (
    <NavigationMenuItem key={link.to}>
      <NavigationMenuLink asChild className={navigationMenuTriggerStyle()}>
        <Link to={link.to} activeProps={{ className: "font-bold" }} activeOptions={{ exact: true }}>
          {link.title}
        </Link>
      </NavigationMenuLink>
    </NavigationMenuItem>
  ))
}
