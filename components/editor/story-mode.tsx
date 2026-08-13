"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useDiagram } from "@/stores/diagram"
import type { StoryStep } from "@/lib/schema/types"
import { Button } from "@/components/ui/button"
import { Mascot } from "@/components/mascot/mascot"
import { BookOpen, ChevronLeft, ChevronRight, Play, X, StepForward } from "lucide-react"
import { tableNodeId } from "@/lib/canvas/adapter"
import { cn } from "@/lib/utils"

function deriveSteps(): StoryStep[] {
  const { schema } = useDiagram.getState()
  if (schema.story?.steps.length) return schema.story.steps
  if (schema.chapters.length) {
    return schema.chapters
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((c, i) => ({
        id: c.id,
        title: c.title,
        body: c.description ?? `A tour of the ${c.title} chapter.`,
        focusTableIds: c.memberIds,
        highlightRelationIds: schema.relations
          .filter(
            (r) =>
              c.memberIds.includes(r.fromTableId) && c.memberIds.includes(r.toTableId)
          )
          .map((r) => r.id),
        order: i,
      }))
  }
  return schema.tables.map((t, i) => ({
    id: t.id,
    title: t.name,
    body: t.description ?? `The ${t.name} table holds ${t.columns.length} column${t.columns.length === 1 ? "" : "s"}.`,
    focusTableIds: [t.id],
    highlightRelationIds: [],
    order: i,
  }))
}

export function StoryPanel({ onExit }: { onExit: () => void }) {
  const steps = useMemo(() => deriveSteps(), [])
  const [playing, setPlaying] = useState(false)
  const [stepIndex, setStepIndex] = useState(0)
  const [highlight, setHighlight] = useState(() =>
    steps[0]
      ? {
          tables: steps[0].focusTableIds.map(tableNodeId),
          relations: steps[0].highlightRelationIds.map((id) => `relation:${id}`),
        }
      : { tables: [], relations: [] }
  )

  const applyStep = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, steps.length - 1))
      const step = steps[clamped]
      if (!step) return
      setStepIndex(clamped)
      setHighlight({
        tables: step.focusTableIds.map(tableNodeId),
        relations: step.highlightRelationIds.map((id) => `relation:${id}`),
      })
    },
    [steps]
  )

  useEffect(() => {
    if (!playing || stepIndex >= steps.length - 1) return
    const t = setTimeout(() => {
      const next = stepIndex + 1
      applyStep(next)
      if (next >= steps.length - 1) setPlaying(false)
    }, 3500)
    return () => clearTimeout(t)
  }, [playing, stepIndex, steps.length, applyStep])

  const step = steps[stepIndex]

  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-background/70 backdrop-blur-[2px]">
      <div className="flex items-center justify-between border-b border-border/60 bg-background/80 px-4 py-2.5">
        <span className="inline-flex items-center gap-2 text-sm font-semibold">
          <BookOpen className="size-4 text-ql-accent" />
          Schema Story
        </span>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setPlaying((p) => !p)}>
            {playing ? <X /> : <Play />}
            {playing ? "Pause" : "Autoplay"}
          </Button>
          <Button variant="ghost" size="sm" onClick={onExit}>
            <X />
            Exit
          </Button>
        </div>
      </div>

      <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto p-3">
        {steps.map((s, i) => (
          <button
            key={s.id}
            onClick={() => applyStep(i)}
            className={cn(
              "flex min-w-44 flex-col rounded-lg border p-3 text-left transition-colors",
              i === stepIndex
                ? "border-ql-accent bg-ql-accent/10 ring-1 ring-ql-accent"
                : "border-border bg-card hover:border-ql-accent/40"
            )}
          >
            <span className="text-[0.65rem] font-bold text-muted-foreground">STEP {i + 1}</span>
            <span className="mt-1 font-medium">{s.title}</span>
          </button>
        ))}
      </div>

      <div className="border-t border-border/60 bg-background/90 p-4">
        <div className="mx-auto flex max-w-3xl items-start gap-4">
          <Mascot mood="thinking" className="size-12 shrink-0 text-ql-accent" />
          <div className="min-w-0 flex-1">
            <p className="text-[0.68rem] font-bold tracking-wider text-ql-accent uppercase">
              Step {stepIndex + 1} of {steps.length} — {step.title}
            </p>
            <p className="mt-1.5 text-balance text-sm text-muted-foreground">{step.body}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button variant="ghost" size="icon-sm" aria-label="Previous step" onClick={() => applyStep(stepIndex - 1)} disabled={stepIndex === 0}>
              <ChevronLeft />
            </Button>
            <Button size="sm" onClick={() => applyStep(stepIndex + 1)} disabled={stepIndex >= steps.length - 1}>
              <StepForward />
              Next
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label="Next step" onClick={() => applyStep(stepIndex + 1)} disabled={stepIndex >= steps.length - 1}>
              <ChevronRight />
            </Button>
          </div>
        </div>
      </div>
      <HighlightBridge highlight={highlight} />
    </div>
  )
}

/** Passes the active highlight up to the canvas via a tiny module-level store. */
let bridge = { tables: [] as string[], relations: [] as string[] }
const listeners = new Set<(v: { tables: string[]; relations: string[] }) => void>()
function setBridge(v: { tables: string[]; relations: string[] }) {
  bridge = v
  listeners.forEach((l) => l(v))
}
export function subscribeHighlight(l: (v: { tables: string[]; relations: string[] }) => void) {
  listeners.add(l)
  l(bridge)
  return () => {
    listeners.delete(l)
  }
}

function HighlightBridge({ highlight }: { highlight: { tables: string[]; relations: string[] } }) {
  useEffect(() => {
    setBridge(highlight)
  }, [highlight])
  return null
}
