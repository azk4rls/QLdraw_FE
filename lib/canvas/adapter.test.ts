import { describe, expect, it } from "vitest"
import type { DatabaseSchema } from "@/lib/schema/types"
import type { CanvasState } from "@/lib/canvas/types"
import {
  schemaToNodes,
  schemaToEdges,
  tableNodeId,
  noteNodeId,
  relationEdgeId,
  nodeIdToTableId,
  nodeIdToNoteId,
  edgeToRelation,
  TABLE_NODE,
  NOTE_NODE,
  RELATION_EDGE,
} from "@/lib/canvas/adapter"

function schema(): DatabaseSchema {
  return {
    version: 1,
    tables: [
      {
        id: "t1",
        name: "users",
        columns: [
          {
            id: "c1",
            tableId: "t1",
            name: "id",
            dataType: "uuid",
            nullable: false,
            primaryKey: true,
            unique: true,
            position: 0,
          },
        ],
        indexes: [],
        constraints: [],
      },
      {
        id: "t2",
        name: "orders",
        columns: [],
        indexes: [],
        constraints: [],
      },
    ],
    relations: [
      {
        id: "r1",
        fromTableId: "t1",
        fromColumnIds: ["c1"],
        toTableId: "t2",
        toColumnIds: [],
        cardinality: "1:N",
        identifying: false,
        optional: true,
      },
      {
        id: "r2",
        fromTableId: "t2",
        fromColumnIds: [],
        toTableId: "t1",
        toColumnIds: ["c1"],
        cardinality: "1:1",
        identifying: false,
        optional: true,
        hidden: true,
      },
    ],
    chapters: [],
    notes: [
      { id: "n1", text: "TODO", position: { x: 9, y: 9 }, width: 120, height: 80 },
    ],
    metadata: { createdAt: "", updatedAt: "" },
  }
}

function canvas(): CanvasState {
  return {
    tablePositions: { t1: { x: 1, y: 2 } },
    tableSizes: {},
    notePositions: {},
    collapsed: ["t2"],
    hidden: [],
  }
}

describe("id helpers", () => {
  it("round-trips table and note ids", () => {
    expect(nodeIdToTableId(tableNodeId("t1"))).toBe("t1")
    expect(nodeIdToNoteId(noteNodeId("n1"))).toBe("n1")
    expect(nodeIdToTableId("note:n1")).toBeUndefined()
    expect(relationEdgeId("r1")).toBe("relation:r1")
  })
})

describe("schemaToNodes", () => {
  it("maps every table and note to a node", () => {
    const nodes = schemaToNodes(schema(), canvas())
    expect(nodes).toHaveLength(3)
    expect(nodes.filter((n) => n.type === TABLE_NODE)).toHaveLength(2)
    expect(nodes.filter((n) => n.type === NOTE_NODE)).toHaveLength(1)
  })

  it("uses canvas positions and flags", () => {
    const nodes = schemaToNodes(schema(), canvas())
    const users = nodes.find((n) => n.id === tableNodeId("t1"))!
    expect(users.position).toEqual({ x: 1, y: 2 })
    expect((users.data as { collapsed: boolean }).collapsed).toBe(false)

    const orders = nodes.find((n) => n.id === tableNodeId("t2"))!
    expect((orders.data as { collapsed: boolean }).collapsed).toBe(true)

    const note = nodes.find((n) => n.id === noteNodeId("n1"))!
    expect(note.position).toEqual({ x: 9, y: 9 })
    expect((note.data as { note: { text: string } }).note.text).toBe("TODO")
  })

  it("falls back to a default position when the canvas has none", () => {
    const nodes = schemaToNodes(schema(), { ...canvas(), tablePositions: {} })
    expect(nodes.find((n) => n.id === tableNodeId("t1"))!.position).toEqual({ x: 40, y: 40 })
  })
})

describe("schemaToEdges", () => {
  it("skips hidden relations", () => {
    const edges = schemaToEdges(schema())
    expect(edges).toHaveLength(1)
    expect(edges[0].id).toBe(relationEdgeId("r1"))
    expect(edges[0].type).toBe(RELATION_EDGE)
    expect(edges[0].source).toBe(tableNodeId("t1"))
    expect(edges[0].target).toBe(tableNodeId("t2"))
  })

  it("edgeToRelation resolves the source relation", () => {
    const rel = edgeToRelation(schema(), relationEdgeId("r1"))
    expect(rel?.id).toBe("r1")
    expect(edgeToRelation(schema(), "table:oops")).toBeUndefined()
  })
})
