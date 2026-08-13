"use client"

import { useRouter } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api/mock"
import { useUi } from "@/stores/ui"
import { useEditor } from "@/stores/editor"
import { useTheme, resolveDark } from "@/stores/theme"
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command"
import {
  Compass,
  Settings,
  Sun,
  Sparkles,
  PencilRuler,
  ZoomIn,
  BookOpen,
  Users,
} from "lucide-react"

export function AppCommandRing() {
  const router = useRouter()
  const toast = useUi((s) => s.toast)
  const open = useUi((s) => s.commandRingOpen)
  const setOpen = useUi((s) => s.setCommandRingOpen)
  const theme = useTheme((s) => s.theme)
  const setTheme = useTheme((s) => s.setTheme)
  const reduceMotion = useTheme((s) => s.reduceMotion)
  const setReduceMotion = useTheme((s) => s.setReduceMotion)
  const editor = useEditor()

  const projects = useQuery({
    queryKey: ["projects"],
    queryFn: () => api.projects.list(),
    enabled: open,
  })

  const go = (href: string) => {
    setOpen(false)
    router.push(href)
  }

  const toggleTheme = () => {
    const dark = resolveDark(theme)
    setTheme(dark ? "light" : "dark")
    toast({ title: dark ? "Switched to light" : "Switched to dark", type: "success" })
  }

  return (
    <CommandDialog open={open} onOpenChange={setOpen} title="Command Ring">
      <Command shouldFilter={false}>
        <CommandInput placeholder="Type a command or search…" autoFocus />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Navigate">
            <CommandItem value="dashboard" onSelect={() => go("/dashboard")}>
              <Compass />
              Go to Dashboard
              <CommandShortcut>⌘⇧D</CommandShortcut>
            </CommandItem>
            <CommandItem value="team" onSelect={() => go("/team")}>
              <Users />
              Team & members
            </CommandItem>
            <CommandItem value="settings" onSelect={() => go("/settings")}>
              <Settings />
              Settings
            </CommandItem>
          </CommandGroup>

          <CommandGroup heading="Projects">
            {(projects.data ?? []).slice(0, 5).map((p) => (
              <CommandItem
                key={p.id}
                value={`project:${p.name}`}
                onSelect={() => go(`/projects/${p.id}`)}
              >
                <PencilRuler />
                {p.name}
                <span className="ml-auto text-xs text-muted-foreground">{p.workspaceName}</span>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandGroup heading="Canvas">
            <CommandItem
              value="fit-view"
              onSelect={() => {
                setOpen(false)
                editor.focusObject("__fit__")
              }}
            >
              <ZoomIn />
              Fit view
              <CommandShortcut>⌘G</CommandShortcut>
            </CommandItem>
            <CommandItem
              value="story-mode"
              onSelect={() => {
                setOpen(false)
                toast({ title: "Story Mode", description: "Open a diagram, then press P on the canvas to toggle.", type: "info" })
              }}
            >
              <BookOpen />
              Story Mode
              <CommandShortcut>P</CommandShortcut>
            </CommandItem>
          </CommandGroup>

          <CommandGroup heading="Preferences">
            <CommandItem value="toggle-theme" onSelect={toggleTheme}>
              <Sun />
              Toggle theme
            </CommandItem>
            <CommandItem
              value="reduce-motion"
              onSelect={() => {
                setReduceMotion(!reduceMotion)
                toast({ title: reduceMotion ? "Motion restored" : "Motion reduced", type: "success" })
              }}
            >
              <Sparkles />
              Toggle reduced motion
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
