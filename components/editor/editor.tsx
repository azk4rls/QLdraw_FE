"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { ReactFlowProvider, useReactFlow } from "@xyflow/react"
import { api } from "@/lib/api/mock"
import { useDiagram } from "@/stores/diagram"
import { useEditor } from "@/stores/editor"
import { useUi } from "@/stores/ui"
import { KEYBOARD_SHORTCUTS, type ToolMode } from "@/config/constants"
import { EditorToolbar, type EditorMode } from "@/components/editor/toolbar"
import { Canvas } from "@/components/editor/canvas"
import { Inspector } from "@/components/editor/inspector"
import { PresenceBar } from "@/components/editor/presence-bar"
import { DetectivePanel } from "@/components/editor/detective"
import { TimeMachinePanel } from "@/components/editor/time-machine"
import { DataLabPanel } from "@/components/editor/data-lab"
import { StoryPanel, subscribeHighlight } from "@/components/editor/story-mode"
import { AppCommandRing } from "@/components/shell/app-command-ring"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/shared/skeleton"
import { ErrorState } from "@/components/shared/empty-state"
import { ChevronRight, Save, Eye } from "lucide-react"
import { cn } from "@/lib/utils"

export function Editor({ diagramId }: { diagramId: string }) {
  const load = useDiagram((s) => s.load)
  const saveState = useDiagram((s) => s.saveState)
  const diagram = useDiagram((s) => ({ name: s.name, id: s.id }))
  const reset = useDiagram((s) => s.reset)
  const cheatsheetOpen = useEditor((s) => s.cheatsheetOpen)
  const setCheatsheetOpen = useEditor((s) => s.setCheatsheetOpen)
  const inspector = useEditor((s) => s.inspector)
  const toggleInspector = useEditor((s) => s.toggleInspector)

  const [mode, setMode] = useState<EditorMode>("canvas")
  const [highlight, setHighlight] = useState<string[]>([])

  const detail = useQuery({
    queryKey: ["diagram", diagramId],
    queryFn: () => api.diagrams.get(diagramId),
  })

  useEffect(() => {
    if (detail.data) load(detail.data)
  }, [detail.data, load])

  useEffect(() => {
    return subscribeHighlight((v) => setHighlight([...v.tables, ...v.relations]))
  }, [])

  useEffect(() => () => reset(), [reset])

  if (detail.isLoading) {
    return (
      <div className="flex h-svh flex-col gap-3 p-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-full w-full" />
      </div>
    )
  }

  if (detail.isError || !detail.data) {
    return (
      <div className="flex h-svh items-center justify-center">
        <ErrorState
          title="Diagram not found"
          cause={detail.error?.message}
          onBack={() => window.history.back()}
        />
      </div>
    )
  }

  return (
    <div className="flex h-svh flex-col overflow-hidden">
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-border/60 bg-background px-3">
        <Button variant="ghost" size="sm" render={<Link href="/dashboard" />} className="text-muted-foreground">
          <ChevronRight className="size-4 rotate-180" />
        </Button>
        <div className="flex min-w-0 items-center gap-1 text-sm">
          <Link href="/dashboard" className="truncate text-muted-foreground hover:text-foreground">
            {detail.data.projectName}
          </Link>
          <ChevronRight className="size-3.5 text-muted-foreground" />
          <span className="truncate font-medium">{diagram.name}</span>
        </div>
        <div className="flex-1" />
        <span
          className={cn(
            "hidden items-center gap-1.5 text-xs sm:inline-flex",
            saveState === "offline" || saveState === "reconnecting"
              ? "text-ql-signal"
              : saveState === "saved"
                ? "text-emerald-600"
                : "text-muted-foreground"
          )}
        >
          {saveState === "saved" ? (
            <>
              <Save className="size-3.5" /> Saved
            </>
          ) : (
            <span className="inline-flex size-1.5 animate-pulse rounded-full bg-current" />
          )}
          <span className="hidden md:inline">{saveState}</span>
        </span>
        <Button
          variant="ghost"
          size="sm"
          aria-pressed={inspector}
          onClick={toggleInspector}
          className="text-muted-foreground"
        >
          <Eye className={cn("size-4", inspector && "text-ql-accent")} />
          <span className="hidden lg:inline">Inspector</span>
        </Button>
        <PresenceBar />
      </div>

      <ReactFlowProvider>
        <EditorShortcuts mode={mode} onMode={setMode} />
        <EditorToolbar mode={mode} onMode={setMode} />
        <div className="relative flex min-h-0 flex-1">
          <div className="min-w-0 flex-1">
            <Canvas highlightIds={highlight} />
          </div>

          {mode === "detective" && (
            <OverlayPanel>
              <DetectivePanel />
            </OverlayPanel>
          )}
          {mode === "time-machine" && (
            <OverlayPanel>
              <TimeMachinePanel />
            </OverlayPanel>
          )}
          {mode === "data-lab" && (
            <OverlayPanel>
              <DataLabPanel />
            </OverlayPanel>
          )}
          {mode === "story" && <StoryPanel onExit={() => setMode("canvas")} />}

          {mode === "canvas" && inspector && <Inspector />}
        </div>
      </ReactFlowProvider>

      <AppCommandRing />

      <Dialog open={cheatsheetOpen} onOpenChange={setCheatsheetOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Shortcuts</DialogTitle>
          </DialogHeader>
          <ul className="max-h-80 space-y-1 overflow-y-auto">
            {KEYBOARD_SHORTCUTS.map((s) => (
              <li key={s.keys} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">{s.label}</span>
                <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[0.65rem]">
                  {s.keys}
                </kbd>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function EditorShortcuts({
  mode,
  onMode,
}: {
  mode: EditorMode
  onMode: (m: EditorMode) => void
}) {
  const { fitView } = useReactFlow()
  const setCommandRingOpen = useUi((s) => s.setCommandRingOpen)
  const undo = useDiagram((s) => s.undo)
  const redo = useDiagram((s) => s.redo)
  const setSearchOpen = useEditor((s) => s.setSearchOpen)
  const toggleFullscreen = useEditor((s) => s.toggleFullscreen)
  const setCheatsheetOpen = useEditor((s) => s.setCheatsheetOpen)
  const closeSurface = useEditor((s) => s.closeSurface)
  const setTool = useEditor((s) => s.setTool)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setCommandRingOpen(true)
        return
      }
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
        return
      }
      if (mod && e.key.toLowerCase() === "f") {
        e.preventDefault()
        setSearchOpen(true)
        return
      }
      if (mod && e.key.toLowerCase() === "g") {
        e.preventDefault()
        fitView({ padding: 0.2, duration: 400 })
        return
      }
      if (e.key === "f" && !mod) {
        toggleFullscreen()
        return
      }
      if (e.key === "p" && !mod) {
        onMode(mode === "story" ? "canvas" : "story")
        return
      }
      if (e.key === "?") {
        setCheatsheetOpen(true)
        return
      }
      if (e.key === "Escape") {
        closeSurface()
        if (mode !== "canvas") onMode("canvas")
        return
      }
      const keyMap: Record<string, ToolMode> = {
        v: "select",
        t: "table",
        r: "relation",
        n: "note",
        c: "comment",
        g: "chapter",
      }
      if (!mod && keyMap[e.key.toLowerCase()]) {
        setTool(keyMap[e.key.toLowerCase()])
        onMode("canvas")
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [
    setCommandRingOpen,
    undo,
    redo,
    setSearchOpen,
    toggleFullscreen,
    setCheatsheetOpen,
    closeSurface,
    setTool,
    fitView,
    mode,
    onMode,
  ])

  return null
}

function OverlayPanel({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-y-0 right-0 z-30 w-full max-w-2xl border-l border-border/60 bg-background/95 shadow-elevated backdrop-blur sm:w-2/3">
      {children}
    </div>
  )
}
