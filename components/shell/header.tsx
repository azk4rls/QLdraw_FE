"use client"

import { useCallback, useState } from "react"
import { useRouter } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api/mock"
import { useUi } from "@/stores/ui"
import { useTheme } from "@/stores/theme"
import { THEMES } from "@/config/constants"
import { Avatar } from "@/components/shared/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { SearchIcon, BellIcon, LogOut, Settings, Sun, CheckCircle2 } from "lucide-react"
import { useSession } from "@/stores/session"

export function Header() {
  const router = useRouter()
  const user = useSession((s) => s.user)
  const signOut = useSession((s) => s.signOut)
  const theme = useTheme((s) => s.theme)
  const setTheme = useTheme((s) => s.setTheme)
  const setCommandRingOpen = useUi((s) => s.setCommandRingOpen)
  const commandRingOpen = useUi((s) => s.commandRingOpen)
  const toast = useUi((s) => s.toast)

  const [q, setQ] = useState("")
  const search = useQuery({
    queryKey: ["search", q],
    queryFn: () => api.search.search(q, "global"),
    enabled: q.trim().length > 0,
  })

  const notifications = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api.notifications.list(),
    enabled: !!user,
  })

  const markRead = useCallback(async () => {
    if (!notifications.data) return
    const unread = notifications.data.filter((n) => !n.read)
    if (!unread.length) return
    await api.notifications.markRead(unread.map((n) => n.id))
    notifications.refetch()
    toast({ title: "All caught up", type: "success" })
  }, [notifications, toast])

  const unread = notifications.data?.filter((n) => !n.read).length ?? 0

  async function onSignOut() {
    await signOut()
    router.push("/sign-in")
  }

  const groups = search.data ?? []

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border/60 bg-background/80 px-3 backdrop-blur">
      <div className="flex items-center gap-1 text-sm text-muted-foreground">
        <span className="hidden sm:inline">Workspace</span>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="ghost" size="sm" className="font-medium text-foreground" />
            }
          >
            Personal
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
            <DropdownMenuRadioGroup value="ws_personal">
              <DropdownMenuRadioItem value="ws_personal">Personal</DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="ws_northwind">Northwind Studio</DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="flex-1" />

      <Button
        variant="outline"
        size="sm"
        onClick={() => setCommandRingOpen(true)}
        className="hidden w-56 justify-between text-muted-foreground sm:flex"
      >
        <span className="inline-flex items-center gap-2">
          <SearchIcon className="size-3.5" />
          Search…
        </span>
        <kbd className="rounded border border-border bg-muted px-1 font-mono text-[0.65rem]">⌘K</kbd>
      </Button>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon" className="relative" />}
          aria-label="Notifications"
        >
          <BellIcon className="size-4" />
          {unread > 0 && (
            <span className="absolute top-1 right-1 flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-ql-signal opacity-60" />
              <span className="relative inline-flex size-2.5 rounded-full bg-ql-signal" />
            </span>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80">
          <DropdownMenuLabel className="flex items-center justify-between">
            Notifications
            <Button variant="ghost" size="xs" onClick={markRead}>
              <CheckCircle2 />
              Mark all read
            </Button>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {(notifications.data ?? []).slice(0, 6).map((n) => (
            <DropdownMenuItem key={n.id} onClick={() => n.href && router.push(n.href)}>
              <span className="flex min-w-0 flex-col">
                <span className={`text-sm ${n.read ? "text-muted-foreground" : "font-medium"}`}>
                  {n.title}
                </span>
                {n.body && <span className="truncate text-xs text-muted-foreground">{n.body}</span>}
              </span>
            </DropdownMenuItem>
          ))}
          {notifications.data?.length === 0 && (
            <p className="px-2 py-4 text-center text-sm text-muted-foreground">Nothing yet.</p>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon" />}
          aria-label="Appearance"
        >
          <Sun className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Theme</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={theme} onValueChange={(v) => setTheme(v as typeof theme)}>
            {THEMES.map((t) => (
              <DropdownMenuRadioItem key={t.value} value={t.value}>
                {t.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" className="gap-2 px-1.5" />}
          aria-label="Account"
        >
          {user && <Avatar name={user.name} src={user.avatarUrl} />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>
            <div className="flex flex-col">
              <span className="text-sm font-medium">{user?.name ?? "Detective"}</span>
              <span className="text-xs font-normal text-muted-foreground">{user?.email}</span>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => router.push("/settings")}>
            <Settings />
            Settings
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={onSignOut}>
            <LogOut />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <CommandDialog
        open={commandRingOpen}
        onOpenChange={setCommandRingOpen}
        title="Command Ring"
        description="Search workspaces, projects, diagrams, tables and columns"
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search anything…"
            value={q}
            onValueChange={setQ}
            autoFocus
          />
          <CommandList>
            <CommandEmpty>No matches — try “orders” or “users”.</CommandEmpty>
            {groups.map((g) => (
              <CommandGroup key={g.type} heading={g.title}>
                {g.items.map((item) => (
                  <CommandItem
                    key={item.id}
                    value={`${g.title}:${item.title}`}
                    onSelect={() => {
                      setCommandRingOpen(false)
                      router.push(item.href)
                    }}
                  >
                    <SearchIcon className="size-3.5 text-muted-foreground" />
                    <span>{item.title}</span>
                    {item.subtitle && (
                      <span className="ml-2 truncate text-xs text-muted-foreground">{item.subtitle}</span>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </CommandDialog>
    </header>
  )
}
