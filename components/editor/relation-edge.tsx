"use client"

import { memo } from "react"
import { BaseEdge, EdgeLabelRenderer, getBezierPath, type EdgeProps } from "@xyflow/react"
import type { Relation } from "@/lib/schema/types"
import { useEditor } from "@/stores/editor"
import { cn } from "@/lib/utils"

interface EdgeData {
  relation: Relation
}

export const RelationEdge = memo(function RelationEdge(props: EdgeProps) {
  const { id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, selected } = props
  const relation = (props.data as EdgeData | undefined)?.relation
  const openSurface = useEditor((s) => s.openSurface)

  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    curvature: 0.3,
  })

  const color = relation?.color ?? "var(--ql-accent)"

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        className={cn(relation?.optional && "stroke-dasharray:4 4")}
        style={{
          stroke: selected ? "var(--ql-signal)" : color,
          strokeWidth: selected ? 2.5 : 1.8,
        }}
      />
      {relation?.label && (
        <EdgeLabelRenderer>
          <button
            onClick={(e) => {
              e.stopPropagation()
              openSurface("relation", relation.id)
            }}
            className="nodrag nopan absolute -translate-x-1/2 -translate-y-1/2 rounded border border-border bg-popover px-1.5 py-0.5 text-[0.65rem] text-popover-foreground shadow-sm"
            style={{ left: labelX, top: labelY }}
          >
            {relation.label}
          </button>
        </EdgeLabelRenderer>
      )}
    </>
  )
})
