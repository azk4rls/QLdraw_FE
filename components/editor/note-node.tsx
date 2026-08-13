"use client"

import { memo } from "react"
import type { Node, NodeProps } from "@xyflow/react"
import type { NoteNodeData } from "@/lib/canvas/adapter"
import { useEditor } from "@/stores/editor"
import { StickyNote } from "lucide-react"

type NoteFlowNode = Node<NoteNodeData, "noteNode">

export const NoteNode = memo(function NoteNode({
  data,
  selected,
}: NodeProps<NoteFlowNode>) {
  const openSurface = useEditor((s) => s.openSurface)
  const { note } = data
  return (
    <div
      className="group/note cursor-pointer rounded-lg border border-amber-500/40 bg-amber-50 p-3 shadow-sm transition-shadow hover:shadow-md dark:bg-amber-950/40"
      style={{ width: note.width, height: note.height }}
      onClick={(e) => {
        e.stopPropagation()
        openSurface("note", note.id)
      }}
      data-selected={selected}
    >
      <div className="flex h-full flex-col">
        <StickyNote className="mb-1.5 size-3.5 text-amber-600" />
        <p className="text-xs leading-snug whitespace-pre-wrap text-amber-950 dark:text-amber-100">
          {note.text}
        </p>
      </div>
    </div>
  )
})
