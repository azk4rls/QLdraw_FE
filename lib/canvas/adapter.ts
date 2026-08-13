import type { Node, Edge, NodeTypes, EdgeTypes } from "@xyflow/react"
import type { DatabaseSchema, Table, Note, Relation } from "@/lib/schema/types"
import type { CanvasState } from "@/lib/canvas/types"

export const TABLE_NODE = "tableNode"
export const NOTE_NODE = "noteNode"
export const RELATION_EDGE = "relationEdge"

export interface TableNodeData extends Record<string, unknown> {
  table: Table
  accent?: string
  collapsed: boolean
  hidden: boolean
}

export interface NoteNodeData extends Record<string, unknown> {
  note: Note
}

export function tableNodeId(tableId: string): string {
  return `table:${tableId}`
}
export function noteNodeId(noteId: string): string {
  return `note:${noteId}`
}
export function relationEdgeId(relationId: string): string {
  return `relation:${relationId}`
}

export function nodeIdToTableId(nodeId: string): string | undefined {
  return nodeId.startsWith("table:") ? nodeId.slice(6) : undefined
}
export function nodeIdToNoteId(nodeId: string): string | undefined {
  return nodeId.startsWith("note:") ? nodeId.slice(5) : undefined
}

export function chapterAccentFor(schema: DatabaseSchema, tableId: string): string | undefined {
  const chapter = schema.chapters.find((c) => c.memberIds.includes(tableId))
  return chapter?.accent
}

export function schemaToNodes(schema: DatabaseSchema, canvas: CanvasState): Node[] {
  const nodes: Node[] = []
  for (const t of schema.tables) {
    const hidden = canvas.hidden.includes(t.id)
    nodes.push({
      id: tableNodeId(t.id),
      type: TABLE_NODE,
      position: canvas.tablePositions[t.id] ?? { x: 40, y: 40 },
      data: {
        table: t,
        accent: chapterAccentFor(schema, t.id),
        collapsed: canvas.collapsed.includes(t.id),
        hidden,
      } satisfies TableNodeData,
      zIndex: 10,
    })
  }
  for (const n of schema.notes) {
    nodes.push({
      id: noteNodeId(n.id),
      type: NOTE_NODE,
      position: canvas.notePositions[n.id] ?? n.position,
      data: { note: n } satisfies NoteNodeData,
      zIndex: 8,
    })
  }
  return nodes
}

export function schemaToEdges(schema: DatabaseSchema): Edge[] {
  return schema.relations
    .filter((r) => !r.hidden)
    .map((r) => ({
      id: relationEdgeId(r.id),
      type: RELATION_EDGE,
      source: tableNodeId(r.fromTableId),
      target: tableNodeId(r.toTableId),
      data: { relation: r } satisfies { relation: Relation },
      zIndex: 5,
    }))
}

export function edgeToRelation(schema: DatabaseSchema, edgeId: string): Relation | undefined {
  if (!edgeId.startsWith("relation:")) return undefined
  const id = edgeId.slice(9)
  return schema.relations.find((r) => r.id === id)
}

export function tableFromNode(
  schema: DatabaseSchema,
  nodeId: string
): Table | undefined {
  const tableId = nodeIdToTableId(nodeId)
  return tableId ? schema.tables.find((t) => t.id === tableId) : undefined
}

export function noteFromNode(schema: DatabaseSchema, nodeId: string): Note | undefined {
  const noteId = nodeIdToNoteId(nodeId)
  return noteId ? schema.notes.find((n) => n.id === noteId) : undefined
}

export const canvasNodeTypes: NodeTypes = {}
export const canvasEdgeTypes: EdgeTypes = {}
