"use client"

import { memo } from "react"
import { Handle, Position, type Node, type NodeProps } from "@xyflow/react"
import type { TableNodeData } from "@/lib/canvas/adapter"
import { useEditor } from "@/stores/editor"
import { cn } from "@/lib/utils"
import { KeyRound, Link2, Table2, EyeOff } from "lucide-react"

type TableFlowNode = Node<TableNodeData, "tableNode">

export const TableNode = memo(function TableNode({
  data,
  selected,
}: NodeProps<TableFlowNode>) {
  const openSurface = useEditor((s) => s.openSurface)
  const { table, accent, collapsed, hidden } = data

  if (hidden) {
    return (
      <div className="flex w-24 items-center gap-1.5 rounded-lg border border-dashed border-border bg-muted/40 px-2 py-1 text-xs text-muted-foreground">
        <EyeOff className="size-3.5" />
        {table.name}
      </div>
    )
  }

  const shownColumns = collapsed ? table.columns.filter((c) => c.primaryKey) : table.columns

  return (
    <div
      className={cn(
        "group/table w-[260px] overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm transition-shadow hover:shadow-md",
        selected && "shadow-elevated ring-2 ring-ql-accent"
      )}
      onClick={(e) => {
        e.stopPropagation()
        openSurface("table", table.id)
      }}
    >
      <div
        className="flex items-center gap-2 border-b px-3 py-2"
        style={
          accent
            ? { backgroundColor: accent, color: "#fff" }
            : { backgroundColor: "var(--muted)", color: "var(--foreground)" }
        }
      >
        <Table2 className="size-3.5 shrink-0" />
        <span className="truncate font-mono text-xs font-semibold">{table.name}</span>
        {table.isView && (
          <span className="ml-auto rounded bg-background/30 px-1 text-[0.6rem] uppercase">view</span>
        )}
      </div>
      <div className="max-h-64 overflow-y-auto">
        {shownColumns.length === 0 && (
          <p className="px-3 py-2 text-xs text-muted-foreground italic">No columns yet</p>
        )}
        {shownColumns.map((c) => (
          <div
            key={c.id}
            className="flex cursor-pointer items-center gap-1.5 border-b border-border/50 px-3 py-1 text-xs last:border-0 hover:bg-muted/60"
            onClick={(e) => {
              e.stopPropagation()
              openSurface("column", c.id)
            }}
          >
            {c.primaryKey ? (
              <KeyRound className="size-3 shrink-0 text-amber-500" />
            ) : c.foreignKey ? (
              <Link2 className="size-3 shrink-0 text-ql-accent" />
            ) : (
              <span className="size-3 shrink-0" />
            )}
            <span className={cn("truncate font-mono", c.primaryKey && "font-semibold")}>
              {c.name}
            </span>
            <span className="ml-auto truncate text-[0.65rem] text-muted-foreground">
              {c.dataType}
            </span>
          </div>
        ))}
      </div>
      <Handle type="source" position={Position.Right} className="!size-2 !bg-ql-accent" />
      <Handle type="target" position={Position.Left} className="!size-2 !bg-ql-accent" />
    </div>
  )
})
