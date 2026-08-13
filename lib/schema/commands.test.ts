import { describe, expect, it } from "vitest"
import type { DatabaseSchema } from "@/lib/schema/types"
import type { CanvasState } from "@/lib/canvas/types"
import {
  createTable,
  renameTable,
  updateTable,
  deleteTable,
  duplicateTable,
  createColumn,
  updateColumn,
  deleteColumn,
  createRelation,
  updateRelation,
  deleteRelation,
  reverseRelation,
  createNote,
  updateNote,
  deleteNote,
  moveTables,
  applySnapshot,
  newId,
} from "@/lib/schema/commands"

function baseSchema(): DatabaseSchema {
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
    relations: [],
    chapters: [{ id: "ch1", title: "Sales", order: 0, memberIds: ["t1", "t2"] }],
    notes: [],
    metadata: { createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" },
  }
}

function baseCanvas(): CanvasState {
  return {
    tablePositions: { t1: { x: 0, y: 0 }, t2: { x: 100, y: 0 } },
    tableSizes: {},
    notePositions: {},
    collapsed: [],
    hidden: [],
  }
}

const rel = () => ({
  id: "r1",
  fromTableId: "t1",
  fromColumnIds: ["c1"],
  toTableId: "t2",
  toColumnIds: [],
  cardinality: "1:N" as const,
  identifying: false,
  optional: true,
})

describe("createTable", () => {
  it("adds a table to the schema", () => {
    const cmd = createTable({ name: "posts", position: { x: 5, y: 5 } })
    const next = cmd.apply(baseSchema())
    expect(next.tables.map((t) => t.name)).toEqual(["users", "orders", "posts"])
    expect(cmd.undo(next).tables.map((t) => t.name)).toEqual(["users", "orders"])
  })

  it("records the position on the canvas and removes it on undo", () => {
    const cmd = createTable({ name: "posts", position: { x: 5, y: 5 } })
    const canvas = cmd.canvasApply!(baseCanvas())
    expect(Object.values(canvas.tablePositions)).toContainEqual({ x: 5, y: 5 })
    const added = Object.entries(canvas.tablePositions).find(([, v]) => v.x === 5 && v.y === 5)![0]
    const restored = cmd.canvasUndo!(canvas)
    expect(restored.tablePositions[added]).toBeUndefined()
  })
})

describe("renameTable", () => {
  it("renames and undoes", () => {
    const cmd = renameTable("t1", "accounts")
    const next = cmd.apply(baseSchema())
    expect(next.tables.find((t) => t.id === "t1")!.name).toBe("accounts")
    expect(cmd.undo(next).tables.find((t) => t.id === "t1")!.name).toBe("users")
  })
})

describe("updateTable", () => {
  it("applies a description patch and undoes it", () => {
    const cmd = updateTable("t1", { description: "all people" })
    const next = cmd.apply(baseSchema())
    expect(next.tables.find((t) => t.id === "t1")!.description).toBe("all people")
    expect(cmd.undo(next).tables.find((t) => t.id === "t1")!.description).toBeUndefined()
  })
})

describe("deleteTable", () => {
  it("removes the table, cascades relations and chapter members, and restores them on undo", () => {
    const schema = { ...baseSchema(), relations: [rel()] }
    const cmd = deleteTable("t1")
    const next = cmd.apply(schema)
    expect(next.tables.map((t) => t.id)).toEqual(["t2"])
    expect(next.relations).toHaveLength(0)
    expect(next.chapters[0].memberIds).toEqual(["t2"])

    const restored = cmd.undo(next)
    expect(restored.tables.map((t) => t.id)).toEqual(["t1", "t2"])
    expect(restored.relations.map((r) => r.id)).toEqual(["r1"])
    expect(restored.chapters[0].memberIds).toEqual(["t1", "t2"])
  })
})

describe("duplicateTable", () => {
  it("creates a copy with remapped column ids", () => {
    const cmd = duplicateTable("t1")
    const next = cmd.apply(baseSchema())
    expect(next.tables).toHaveLength(3)
    const copy = next.tables.find((t) => t.name === "users_copy")!
    expect(copy.id).not.toBe("t1")
    expect(copy.columns[0].id).not.toBe("c1")
    expect(copy.columns[0].tableId).toBe(copy.id)
    expect(cmd.undo(next).tables).toHaveLength(2)
  })
})

describe("columns", () => {
  it("createColumn appends at the next position and undo removes it", () => {
    const cmd = createColumn("t2", { name: "total", dataType: "numeric" })
    const next = cmd.apply(baseSchema())
    const col = next.tables.find((t) => t.id === "t2")!.columns[0]
    expect(col.name).toBe("total")
    expect(col.position).toBe(0)
    expect(cmd.undo(next).tables.find((t) => t.id === "t2")!.columns).toHaveLength(0)
  })

  it("updateColumn patches a column and undoes", () => {
    const cmd = updateColumn("c1", { nullable: true })
    const next = cmd.apply(baseSchema())
    expect(next.tables[0].columns[0].nullable).toBe(true)
    expect(cmd.undo(next).tables[0].columns[0].nullable).toBe(false)
  })

  it("deleteColumn removes the column and cascades relations, then restores on undo", () => {
    const schema = {
      ...baseSchema(),
      relations: [rel()],
    }
    const cmd = deleteColumn("c1")
    const next = cmd.apply(schema)
    expect(next.tables[0].columns).toHaveLength(0)
    expect(next.relations).toHaveLength(0)
    const restored = cmd.undo(next)
    expect(restored.tables[0].columns[0].id).toBe("c1")
    expect(restored.relations.map((r) => r.id)).toEqual(["r1"])
  })
})

describe("relations", () => {
  it("createRelation adds and undo removes", () => {
    const cmd = createRelation(rel())
    const next = cmd.apply(baseSchema())
    expect(next.relations).toHaveLength(1)
    expect(cmd.undo(next).relations).toHaveLength(0)
  })

  it("updateRelation patches cardinality and undoes", () => {
    const schema = { ...baseSchema(), relations: [rel()] }
    const cmd = updateRelation("r1", { cardinality: "1:1" })
    const next = cmd.apply(schema)
    expect(next.relations[0].cardinality).toBe("1:1")
    expect(cmd.undo(next).relations[0].cardinality).toBe("1:N")
  })

  it("deleteRelation removes and undo restores", () => {
    const schema = { ...baseSchema(), relations: [rel()] }
    const cmd = deleteRelation("r1")
    expect(cmd.apply(schema).relations).toHaveLength(0)
    expect(cmd.undo(cmd.apply(schema)).relations).toHaveLength(1)
  })

  it("reverseRelation swaps endpoints and is its own inverse", () => {
    const schema = { ...baseSchema(), relations: [rel()] }
    const cmd = reverseRelation("r1")
    const next = cmd.apply(schema)
    expect(next.relations[0].fromTableId).toBe("t2")
    expect(next.relations[0].toTableId).toBe("t1")
    const back = cmd.undo(next)
    expect(back.relations[0].fromTableId).toBe("t1")
  })
})

describe("notes", () => {
  it("createNote applies position on canvas and undo cleans up", () => {
    const note = { id: "n1", text: "hi", position: { x: 1, y: 2 }, width: 100, height: 50 }
    const cmd = createNote(note)
    const next = cmd.apply(baseSchema())
    expect(next.notes).toHaveLength(1)
    expect(cmd.canvasApply!(baseCanvas()).notePositions.n1).toEqual({ x: 1, y: 2 })
    expect(cmd.undo(next).notes).toHaveLength(0)
  })

  it("updateNote and deleteNote round-trip", () => {
    const schema = { ...baseSchema(), notes: [{ id: "n1", text: "hi", position: { x: 0, y: 0 }, width: 100, height: 50 }] }
    const upd = updateNote("n1", { text: "bye" })
    const updated = upd.apply(schema)
    expect(updated.notes[0].text).toBe("bye")
    expect(upd.undo(updated).notes[0].text).toBe("hi")

    const del = deleteNote("n1")
    const removed = del.apply(schema)
    expect(removed.notes).toHaveLength(0)
    expect(del.undo(removed).notes).toHaveLength(1)
  })
})

describe("moveTables", () => {
  it("moves table and note positions, restores on canvas undo, schema untouched", () => {
    const schema = baseSchema()
    const canvas = { ...baseCanvas(), notePositions: { n1: { x: 0, y: 0 } } }
    const cmd = moveTables([
      { id: "t1", position: { x: 500, y: 500 } },
      { id: "n1", position: { x: 300, y: 300 } },
    ])
    const moved = cmd.canvasApply!(canvas)
    expect(moved.tablePositions.t1).toEqual({ x: 500, y: 500 })
    expect(moved.notePositions.n1).toEqual({ x: 300, y: 300 })
    expect(cmd.canvasUndo!(moved).tablePositions.t1).toEqual({ x: 0, y: 0 })
    expect(cmd.apply(schema)).toBe(schema)
  })
})

describe("applySnapshot", () => {
  it("replaces the schema and restores the previous one on undo", () => {
    const replacement: DatabaseSchema = {
      version: 1,
      tables: [],
      relations: [],
      chapters: [],
      notes: [],
      metadata: { createdAt: "", updatedAt: "" },
    }
    const cmd = applySnapshot(replacement)
    const next = cmd.apply(baseSchema())
    expect(next.tables).toHaveLength(0)
    expect(cmd.undo(next).tables).toHaveLength(2)
  })
})

describe("newId", () => {
  it("prefixes and is unique", () => {
    const a = newId("t")
    const b = newId("t")
    expect(a.startsWith("t_")).toBe(true)
    expect(a).not.toBe(b)
  })
})
