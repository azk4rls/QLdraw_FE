"use client"

import { memo, useCallback, useEffect, useMemo, useState, type MouseEvent as ReactMouseEvent } from "react"
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useReactFlow,
  applyNodeChanges,
  applyEdgeChanges,
  type Node,
  type Edge,
  type NodeChange,
  type EdgeChange,
  type Connection,
  type OnNodeDrag,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import { useDiagram } from "@/stores/diagram"
import { useEditor } from "@/stores/editor"
import { usePresence } from "@/stores/presence"
import {
  schemaToNodes,
  schemaToEdges,
  nodeIdToTableId,
  nodeIdToNoteId,
  TABLE_NODE,
  NOTE_NODE,
  RELATION_EDGE,
} from "@/lib/canvas/adapter"
import {
  createTable,
  deleteTable,
  deleteNote,
  createNote,
  createRelation,
  deleteRelation,
  moveTables,
  newId,
} from "@/lib/schema/commands"
import type { DatabaseSchema } from "@/lib/schema/types"
import { TableNode } from "@/components/editor/table-node"
import { NoteNode } from "@/components/editor/note-node"
import { RelationEdge } from "@/components/editor/relation-edge"
import { toastInfo } from "@/stores/ui"

const nodeTypes = { [TABLE_NODE]: TableNode, [NOTE_NODE]: NoteNode }
const edgeTypes = { [RELATION_EDGE]: RelationEdge }

function buildRelation(schema: DatabaseSchema, conn: Connection): boolean {
  const fromId = nodeIdToTableId(String(conn.source))
  const toId = nodeIdToTableId(String(conn.target))
  if (!fromId || !toId) return false
  const from = schema.tables.find((t) => t.id === fromId)
  const to = schema.tables.find((t) => t.id === toId)
  if (!from || !to) return false
  const fromCol = from.columns.find((c) => c.primaryKey) ?? from.columns[0]
  const toCol = to.columns.find((c) => c.primaryKey) ?? to.columns[0]
  if (!fromCol || !toCol) {
    toastInfo("Both tables need a column first", "Add a column, then connect.")
    return false
  }
  useDiagram.getState().executeAndToast(
    createRelation({
      id: newId("r"),
      fromTableId: fromId,
      fromColumnIds: [fromCol.id],
      toTableId: toId,
      toColumnIds: [toCol.id],
      cardinality: "1:N",
      identifying: false,
      optional: true,
    }),
    `Relation ${from.name} → ${to.name}`
  )
  return true
}

export const Canvas = memo(function Canvas({
  highlightIds = [],
}: {
  highlightIds?: string[]
}) {
  const schema = useDiagram((s) => s.schema)
  const canvas = useDiagram((s) => s.canvas)
  const tool = useEditor((s) => s.tool)
  const setSelection = useEditor((s) => s.setSelection)
  const grid = useEditor((s) => s.grid)
  const minimap = useEditor((s) => s.minimap)
  const executeAndToast = useDiagram((s) => s.executeAndToast)
  const cursors = usePresence((s) => s.cursors)
  const { screenToFlowPosition } = useReactFlow()

  const nodes = useMemo(() => schemaToNodes(schema, canvas), [schema, canvas])
  const edges = useMemo(() => schemaToEdges(schema), [schema])

  const [rfNodes, setRfNodes] = useState<Node[]>(nodes)
  const [rfEdges, setRfEdges] = useState<Edge[]>(edges)

  useEffect(() => setRfNodes(nodes), [nodes])
  useEffect(() => setRfEdges(edges), [edges])

  const highlight = useMemo(() => new Set(highlightIds), [highlightIds])

  useEffect(() => {
    setRfNodes((prev) =>
      prev.map((n) => ({
        ...n,
        className: highlight.has(n.id) ? "ql-node-highlight" : undefined,
        zIndex: highlight.has(n.id) ? 30 : n.zIndex,
      }))
    )
  }, [highlight])

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => setRfNodes((nds) => applyNodeChanges(changes, nds)),
    []
  )
  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => setRfEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  )

  const onNodeDragStop: OnNodeDrag = useCallback(
    (_event, node) => {
      const tableId = nodeIdToTableId(node.id)
      const noteId = nodeIdToNoteId(node.id)
      const id = tableId ?? noteId
      if (!id) return
      useDiagram.getState().execute(
        moveTables([{ id, position: { x: node.position.x, y: node.position.y } }])
      )
    },
    []
  )

  const onNodesDelete = useCallback(
    (deleted: Node[]) => {
      for (const n of deleted) {
        const tableId = nodeIdToTableId(n.id)
        if (tableId) {
          useDiagram.getState().executeAndToast(deleteTable(tableId))
          continue
        }
        const noteId = nodeIdToNoteId(n.id)
        if (noteId) useDiagram.getState().executeAndToast(deleteNote(noteId))
      }
    },
    []
  )

  const onEdgesDelete = useCallback(
    (deleted: Edge[]) => {
      for (const e of deleted) {
        if (e.id.startsWith("relation:")) {
          useDiagram.getState().executeAndToast(deleteRelation(e.id.slice(9)))
        }
      }
    },
    []
  )

  const onConnect = useCallback(
    (conn: Connection) => {
      if (tool !== "relation") {
        toastInfo("Switch to the Relation tool", "Press R to connect tables.")
        return
      }
      buildRelation(schema, conn)
    },
    [tool, schema]
  )

  const onPaneClick = useCallback(
    (event: ReactMouseEvent<Element>) => {
      const position = screenToFlowPosition({ x: event.clientX, y: event.clientY })
      if (tool === "table") {
        executeAndToast(
          createTable({ name: `table_${schema.tables.length + 1}`, position })
        )
      } else if (tool === "note") {
        executeAndToast(
          createNote({
            id: newId("n"),
            text: "New note",
            position,
            width: 220,
            height: 110,
          })
        )
      } else {
        setSelection([])
      }
    },
    [tool, schema.tables.length, executeAndToast, setSelection, screenToFlowPosition]
  )

  const onSelectionChange = useCallback(
    (params: { nodes: Node[]; edges: Edge[] }) => {
      const ids = [
        ...params.nodes.map((n) => n.id),
        ...params.edges.map((e) => e.id),
      ]
      setSelection(ids)
    },
    [setSelection]
  )

  return (
    <div className="ql-grid relative h-full w-full overflow-hidden">
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeDragStop={onNodeDragStop}
        onNodesDelete={onNodesDelete}
        onEdgesDelete={onEdgesDelete}
        onConnect={onConnect}
        onPaneClick={onPaneClick}
        onSelectionChange={onSelectionChange}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        deleteKeyCode={["Delete", "Backspace"]}
        proOptions={{ hideAttribution: true }}
        className="bg-transparent"
        nodesConnectable={tool === "relation"}
        zoomOnScroll
        panOnScroll={false}
        selectionOnDrag
      >
        {grid && <Background gap={16} size={1} color="color-mix(in oklch, var(--ql-ink) 8%, transparent)" />}
        {minimap && (
          <MiniMap
            pannable
            zoomable
            maskColor="color-mix(in oklch, var(--background) 80%, transparent)"
            nodeColor="var(--ql-accent)"
            className="!bg-background/60"
          />
        )}
        <Controls showInteractive={false} className="!shadow-sm" />
      </ReactFlow>
      {cursors.map((c) => (
        <div
          key={c.userId}
          className="pointer-events-none absolute z-40"
          style={{ left: c.x, top: c.y, color: c.color }}
        >
          <svg width="14" height="18" viewBox="0 0 14 18" className="drop-shadow">
            <path d="M1 1l11 6-4.6 1.2L5.5 15.5z" fill="currentColor" />
          </svg>
          <span
            className="ml-2 inline-block -translate-y-2 rounded px-1.5 py-0.5 text-[0.65rem] font-semibold text-white"
            style={{ backgroundColor: c.color }}
          >
            {c.label}
          </span>
        </div>
      ))}
    </div>
  )
})
