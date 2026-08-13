"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api/mock"
import { Logo } from "@/components/brand/logo"
import { cn } from "@/lib/utils"
import { LayoutDashboard, FolderKanban, Users, Settings, PenTool } from "lucide-react"

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/team", label: "Team", icon: Users },
  { href: "/settings", label: "Settings", icon: Settings },
]

export function Sidebar() {
  const pathname = usePathname()
  const recent = useQuery({
    queryKey: ["recent-diagrams"],
    queryFn: () => api.diagrams.list(),
  })

  return (
    <aside className="hidden w-56 shrink-0 flex-col border-r border-border/60 bg-sidebar md:flex">
      <div className="flex h-14 items-center border-b border-border/60 px-4">
        <Link href="/dashboard" aria-label="QLdraw home">
          <Logo />
        </Link>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto p-2">
        {NAV.map((item) => {
          const active = pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                active && "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
              )}
            >
              <item.icon className="size-4" />
              {item.label}
            </Link>
          )
        })}
        <p className="px-2.5 pt-4 pb-1 text-[0.68rem] font-semibold tracking-wider text-muted-foreground uppercase">
          Recent diagrams
        </p>
        {(recent.data ?? []).slice(0, 5).map((d) => (
          <Link
            key={d.id}
            href={`/diagram/${d.id}`}
            className={cn(
              "flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              pathname === `/diagram/${d.id}` && "bg-sidebar-accent font-medium"
            )}
          >
            <PenTool className="size-4 text-ql-accent" />
            <span className="truncate">{d.name}</span>
          </Link>
        ))}
      </nav>
      <div className="border-t border-border/60 p-3 text-xs text-muted-foreground">
        <p className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-emerald-500" />
          Mock API — all data is local
        </p>
      </div>
    </aside>
  )
}
