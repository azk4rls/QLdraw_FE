"use client"

import Link from "next/link"
import { useReactFlow } from "@xyflow/react"
import { useDiagram } from "@/stores/diagram"
import { useEditor } from "@/stores/editor"
import {
  TOOL_KEYS,
  SAVE_STATE_LABEL,
  type ToolMode,
  type SaveState,
} from "@/config/constants"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import {
  MousePointer2,
  Table2,
  Waypoints,
  StickyNote,
  MessageSquare,
  Layers,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Maximize,
  Grid3X3,
  PanelsTopLeft,
  ShieldCheck,
  History,
  FlaskConical,
  BookOpen,
  ChevronDown,
  CloudOff,
} from "lucide-react"

const TOOLS: { mode: ToolMode; label: string; icon: typeof MousePointer2; key: string }[] = [
  { mode: "select", label: "Select", icon: MousePointer2, key: TOOL_KEYS.select },
  { mode: "table", label: "Table", icon: Table2, key: TOOL_KEYS.table },
  { mode: "relation", label: "Relation", icon: Waypoints, key: TOOL_KEYS.relation },
  { mode: "note", label: "Note", icon: StickyNote, key: TOOL_KEYS.note },
  { mode: "comment", label: "Comment", icon: MessageSquare, key: TOOL_KEYS.comment },
  { mode: "chapter", label: "Chapter", icon: Layers, key: TOOL_KEYS.chapter },
]

export type EditorMode = "canvas" | "detective" | "time-machine" | "data-lab" | "story"

export function EditorToolbar({
  mode,
  onMode,
}: {
  mode: EditorMode
  onMode: (m: EditorMode) => void
}) {
  const tool = useEditor((s) => s.tool)
  const setTool = useEditor((s) => s.setTool)
  const canUndo = useDiagram((s) => s.undoStack.length > 0)
  const canRedo = useDiagram((s) => s.redoStack.length > 0)
  const undo = useDiagram((s) => s.undo)
  const redo = useDiagram((s) => s.redo)
  const grid = useEditor((s) => s.grid)
  const toggleGrid = useEditor((s) => s.toggleGrid)
  const minimap = useEditor((s) => s.minimap)
  const toggleMinimap = useEditor((s) => s.toggleMinimap)
  const inspector = useEditor((s) => s.inspector)
  const toggleInspector = useEditor((s) => s.toggleInspector)
  const fullscreen = useEditor((s) => s.fullscreen)
  const toggleFullscreen = useEditor((s) => s.toggleFullscreen)
  const saveState = useDiagram((s) => s.saveState)
  const diagram = useDiagram((s) => ({ name: s.name, id: s.id, revision: s.revision }))

  const rf = useReactFlow()

  const modeButtons: { mode: EditorMode; label: string; icon: typeof ShieldCheck }[] = [
    { mode: "detective", label: "Detective", icon: ShieldCheck },
    { mode: "time-machine", label: "Time Machine", icon: History },
    { mode: "data-lab", label: "Data Lab", icon: FlaskConical },
    { mode: "story", label: "Story", icon: BookOpen },
  ]

  return (
    <TooltipProvider>
      <div className="flex h-11 shrink-0 items-center gap-1 border-b border-border/60 bg-background/90 px-2 backdrop-blur">
        <div className="flex min-w-0 items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            render={<Link href="/dashboard" />}
            className="text-muted-foreground"
            aria-label="Back to dashboard"
          >
            <ChevronDown className="size-4 rotate-90" />
          </Button>
          <span className="max-w-40 truncate text-sm font-medium sm:max-w-xs">{diagram.name}</span>
          <span className="hidden rounded bg-muted px-1.5 py-0.5 font-mono text-[0.65rem] text-muted-foreground sm:inline">
            r{diagram.revision}
          </span>
        </div>

        <div className="mx-2 h-5 w-px bg-border" />

        <div className="flex items-center gap-0.5">
          {TOOLS.map((t) => (
            <Tooltip key={t.mode}>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t.label}
                    aria-pressed={tool === t.mode && mode === "canvas"}
                    onClick={() => {
                      setTool(t.mode)
                      onMode("canvas")
                    }}
                    className={cn(tool === t.mode && mode === "canvas" && "bg-muted text-foreground")}
                  />
                }
              >
                <t.icon className="size-4" />
              </TooltipTrigger>
              <TooltipContent>
                {t.label} <kbd className="ml-1 font-mono">{t.key}</kbd>
              </TooltipContent>
            </Tooltip>
          ))}
        </div>

        <div className="mx-2 h-5 w-px bg-border" />

        <div className="flex items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button variant="ghost" size="icon-sm" aria-label="Undo" disabled={!canUndo} onClick={undo} />
              }
            >
              <Undo2 className="size-4" />
            </TooltipTrigger>
            <TooltipContent>Undo <kbd>⌘Z</kbd></TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button variant="ghost" size="icon-sm" aria-label="Redo" disabled={!canRedo} onClick={redo} />
              }
            >
              <Redo2 className="size-4" />
            </TooltipTrigger>
            <TooltipContent>Redo <kbd>⌘⇧Z</kbd></TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button variant="ghost" size="icon-sm" aria-label="Zoom out" onClick={() => rf.zoomOut()} />
              }
            >
              <ZoomOut className="size-4" />
            </TooltipTrigger>
            <TooltipContent>Zoom out</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button variant="ghost" size="icon-sm" aria-label="Zoom in" onClick={() => rf.zoomIn()} />
              }
            >
              <ZoomIn className="size-4" />
            </TooltipTrigger>
            <TooltipContent>Zoom in</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button variant="ghost" size="icon-sm" aria-label="Fit view" onClick={() => rf.fitView({ padding: 0.2 })} />
              }
            >
              <Maximize className="size-4" />
            </TooltipTrigger>
            <TooltipContent>Fit view <kbd>⌘G</kbd></TooltipContent>
          </Tooltip>
        </div>

        <div className="mx-2 h-5 w-px bg-border" />

        <div className="flex items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button variant="ghost" size="icon-sm" aria-pressed={grid} aria-label="Toggle grid" onClick={toggleGrid} />
              }
            >
              <Grid3X3 className={cn("size-4", !grid && "text-muted-foreground")} />
            </TooltipTrigger>
            <TooltipContent>Grid</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button variant="ghost" size="icon-sm" aria-pressed={minimap} aria-label="Toggle minimap" onClick={toggleMinimap} />
              }
            >
              <PanelsTopLeft className={cn("size-4", !minimap && "text-muted-foreground")} />
            </TooltipTrigger>
            <TooltipContent>Minimap</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger
              render={
                <Button variant="ghost" size="icon-sm" aria-pressed={fullscreen} aria-label="Fullscreen" onClick={toggleFullscreen} />
              }
            >
              <Maximize className={cn("size-4", !fullscreen && "text-muted-foreground")} />
            </TooltipTrigger>
            <TooltipContent>Fullscreen <kbd>F</kbd></TooltipContent>
          </Tooltip>
        </div>

        <div className="mx-2 h-5 w-px bg-border" />

        <div className="flex items-center gap-0.5">
          {modeButtons.map((m) => (
            <Tooltip key={m.mode}>
              <TooltipTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={m.label}
                    aria-pressed={mode === m.mode}
                    onClick={() => onMode(mode === m.mode ? "canvas" : m.mode)}
                    className={cn(mode === m.mode && "bg-ql-accent/10 text-ql-accent")}
                  />
                }
              >
                <m.icon className="size-4" />
              </TooltipTrigger>
              <TooltipContent>{m.label}</TooltipContent>
            </Tooltip>
          ))}
        </div>

        <div className="flex-1" />

        <div className="flex items-center gap-2">
          <SaveStateBadge state={saveState} />
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button variant="outline" size="sm" />}
            >
              <span className="hidden sm:inline">Diagram</span>
              <ChevronDown className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Editor options</DropdownMenuLabel>
              <DropdownMenuItem onSelect={() => toggleInspector()}>
                {inspector ? "Hide inspector" : "Show inspector"}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => onMode("story")}>Story Mode</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onMode("detective")}>Schema Detective</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onMode("time-machine")}>Time Machine</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onMode("data-lab")}>Data Lab</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </TooltipProvider>
  )
}

function SaveStateBadge({ state }: { state: SaveState }) {
  const offline = state === "offline" || state === "reconnecting"
  return (
    <span
      className={cn(
        "hidden items-center gap-1.5 rounded-full px-2 py-0.5 text-xs sm:inline-flex",
        offline
          ? "bg-ql-signal/10 text-ql-signal"
          : state === "saved"
            ? "bg-emerald-500/10 text-emerald-600"
            : "bg-muted text-muted-foreground"
      )}
    >
      {offline && <CloudOff className="size-3" />}
      <span className="inline-flex size-1.5 rounded-full bg-current" />
      {SAVE_STATE_LABEL[state]}
    </span>
  )
}
