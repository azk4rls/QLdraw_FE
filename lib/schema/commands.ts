import type {
  DatabaseSchema,
  Table,
  Column,
  Relation,
  Note,
  Chapter,
  Index,
  CheckConstraint,
  ID,
} from "@/lib/schema/types"
import type { CanvasState } from "@/lib/canvas/types"

export interface SchemaCommand {
  type: string
  label: string
  /** Apply the mutation to a schema snapshot. Pure. */
  apply: (s: DatabaseSchema) => DatabaseSchema
  /** Undo the mutation, given the post-apply schema. Pure. */
  undo: (s: DatabaseSchema) => DatabaseSchema
  /** Optional canvas-side effect (layout). */
  canvasApply?: (c: CanvasState) => CanvasState
  canvasUndo?: (c: CanvasState) => CanvasState
}

/* ------------------------------- helpers ------------------------------- */

export function findTable(s: DatabaseSchema, tableId: ID): Table | undefined {
  return s.tables.find((t) => t.id === tableId)
}

export function findColumn(s: DatabaseSchema, columnId: ID): Column | undefined {
  for (const t of s.tables) {
    const c = t.columns.find((col) => col.id === columnId)
    if (c) return c
  }
  return undefined
}

export function findTableOfColumn(
  s: DatabaseSchema,
  columnId: ID
): Table | undefined {
  return s.tables.find((t) => t.columns.some((c) => c.id === columnId))
}

export function findRelation(s: DatabaseSchema, relationId: ID): Relation | undefined {
  return s.relations.find((r) => r.id === relationId)
}

export function findNote(s: DatabaseSchema, noteId: ID): Note | undefined {
  return s.notes.find((n) => n.id === noteId)
}

export function findChapter(s: DatabaseSchema, chapterId: ID): Chapter | undefined {
  return s.chapters.find((c) => c.id === chapterId)
}

export function newId(prefix: string): ID {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`
}

function updateTableEntity(
  s: DatabaseSchema,
  tableId: ID,
  fn: (t: Table) => Table
): DatabaseSchema {
  return {
    ...s,
    tables: s.tables.map((t) => (t.id === tableId ? fn(t) : t)),
  }
}

function updateColumnInTable(
  s: DatabaseSchema,
  columnId: ID,
  fn: (c: Column) => Column
): DatabaseSchema {
  return {
    ...s,
    tables: s.tables.map((t) =>
      t.columns.some((c) => c.id === columnId)
        ? { ...t, columns: t.columns.map((c) => (c.id === columnId ? fn(c) : c)) }
        : t
    ),
  }
}

/** Column ordering: PKs first, then insertion order. */
function defaultPosition(s: DatabaseSchema, tableId: ID): number {
  const t = findTable(s, tableId)
  if (!t) return 0
  const cols = [...t.columns].sort((a, b) => {
    if (a.primaryKey !== b.primaryKey) return a.primaryKey ? -1 : 1
    return a.position - b.position
  })
  return cols.length ? cols[cols.length - 1].position + 1 : 0
}

/* ------------------------------ table cmds ----------------------------- */

export interface CreateTableInput {
  id?: ID
  name: string
  schema?: string
  description?: string
  position?: { x: number; y: number }
}

export function createTable(input: CreateTableInput): SchemaCommand {
  const table: Table = {
    id: input.id ?? newId("t"),
    name: input.name,
    schema: input.schema,
    description: input.description,
    columns: [],
    indexes: [],
    constraints: [],
  }
  return {
    type: "table.create",
    label: `Create table ${table.name}`,
    apply: (s) => ({ ...s, tables: [...s.tables, table] }),
    undo: (s) => ({ ...s, tables: s.tables.filter((t) => t.id !== table.id) }),
    canvasApply: (c) =>
      input.position
        ? {
            ...c,
            tablePositions: { ...c.tablePositions, [table.id]: input.position },
          }
        : c,
    canvasUndo: (c) => {
      const next = { ...c.tablePositions }
      delete next[table.id]
      return { ...c, tablePositions: next }
    },
  }
}

export function renameTable(tableId: ID, name: string): SchemaCommand {
  let before: string | undefined
  return {
    type: "table.update",
    label: `Rename table`,
    apply: (s) => {
      const t = findTable(s, tableId)
      if (!t) return s
      before = t.name
      return updateTableEntity(s, tableId, (prev) => ({ ...prev, name }))
    },
    undo: (s) =>
      before !== undefined
        ? updateTableEntity(s, tableId, (prev) => ({ ...prev, name: before! }))
        : s,
  }
}

export function updateTable(tableId: ID, patch: Partial<Table>): SchemaCommand {
  let before: Partial<Table> | undefined
  return {
    type: "table.update",
    label: `Update table`,
    apply: (s) => {
      const t = findTable(s, tableId)
      if (!t) return s
      before = {}
      for (const key of Object.keys(patch) as (keyof Table)[]) {
        if (key === "columns" || key === "indexes" || key === "constraints") continue
        ;(before as Record<string, unknown>)[key] = t[key as keyof Table]
      }
      return updateTableEntity(s, tableId, (prev) => ({ ...prev, ...patch, id: prev.id }))
    },
    undo: (s) => (before ? updateTableEntity(s, tableId, (prev) => ({ ...prev, ...before })) : s),
  }
}

export function deleteTable(tableId: ID): SchemaCommand {
  let removed: Table | undefined
  let removedRelations: Relation[] = []
  let removedChapters: Chapter[] = []
  let removedNotes: Note[] = []
  let tableIndex = -1
  return {
    type: "table.delete",
    label: `Delete table`,
    apply: (s) => {
      removed = findTable(s, tableId)
      if (!removed) return s
      tableIndex = s.tables.findIndex((t) => t.id === tableId)
      removedRelations = s.relations.filter(
        (r) => r.fromTableId === tableId || r.toTableId === tableId
      )
      removedChapters = s.chapters
      removedNotes = s.notes
      const removedIds = new Set(removedRelations.map((r) => r.id))
      return {
        ...s,
        tables: s.tables.filter((t) => t.id !== tableId),
        relations: s.relations.filter((r) => !removedIds.has(r.id)),
        chapters: s.chapters.map((ch) => ({
          ...ch,
          memberIds: ch.memberIds.filter((m) => m !== tableId),
        })),
        notes: s.notes.map((n) =>
          n.chapterId === tableId ? { ...n, chapterId: undefined } : n
        ),
      }
    },
    undo: (s) => {
      if (!removed) return s
      const tables = [...s.tables]
      tables.splice(Math.max(0, tableIndex), 0, removed)
      return {
        ...s,
        tables,
        relations: [...s.relations, ...removedRelations],
        chapters: removedChapters,
        notes: removedNotes,
      }
    },
    canvasUndo: (c) => {
      const next = { ...c.tablePositions }
      delete next[tableId]
      return {
        ...c,
        tablePositions: next,
        collapsed: c.collapsed.filter((id) => id !== tableId),
        hidden: c.hidden.filter((id) => id !== tableId),
      }
    },
  }
}

export function duplicateTable(tableId: ID): SchemaCommand {
  const copyId = newId("t")
  let copy: Table | undefined
  return {
    type: "table.duplicate",
    label: `Duplicate table`,
    apply: (s) => {
      const t = findTable(s, tableId)
      if (!t) return s
      const idMap = new Map<string, string>()
      copy = {
        ...t,
        id: copyId,
        name: `${t.name}_copy`,
        columns: t.columns.map((c) => {
          const newColId = newId("c")
          idMap.set(c.id, newColId)
          return { ...c, id: newColId, tableId: copyId }
        }),
        indexes: t.indexes.map((i) => ({
          ...i,
          id: newId("i"),
          columnIds: i.columnIds.map((c) => idMap.get(c) ?? c),
        })),
        constraints: t.constraints.map((cc) => ({ ...cc, id: newId("cc") })),
      }
      const idx = s.tables.findIndex((x) => x.id === tableId)
      const tables = [...s.tables]
      tables.splice(idx + 1, 0, copy)
      return { ...s, tables }
    },
    undo: (s) => ({ ...s, tables: s.tables.filter((t) => t.id !== copyId) }),
  }
}

/* ------------------------------ column cmds ----------------------------- */

export function createColumn(
  tableId: ID,
  input: Partial<Column> & { name: string; dataType?: string }
): SchemaCommand {
  const column: Column = {
    id: input.id ?? newId("c"),
    tableId,
    name: input.name,
    dataType: input.dataType ?? "text",
    nullable: input.nullable ?? true,
    primaryKey: input.primaryKey ?? false,
    unique: input.unique ?? false,
    default: input.default,
    autoIncrement: input.autoIncrement,
    comment: input.comment,
    enumValues: input.enumValues,
    position: 0,
  }
  return {
    type: "column.create",
    label: `Add column ${column.name}`,
    apply: (s) =>
      updateTableEntity(s, tableId, (t) => {
        const position = input.position ?? defaultPosition(s, tableId)
        return {
          ...t,
          columns: [...t.columns, { ...column, position }],
        }
      }),
    undo: (s) =>
      updateTableEntity(s, tableId, (t) => ({
        ...t,
        columns: t.columns.filter((c) => c.id !== column.id),
      })),
  }
}

export function updateColumn(columnId: ID, patch: Partial<Column>): SchemaCommand {
  let before: Partial<Column> | undefined
  return {
    type: "column.update",
    label: `Update column`,
    apply: (s) => {
      const c = findColumn(s, columnId)
      if (!c) return s
      before = {}
      for (const key of Object.keys(patch) as (keyof Column)[]) {
        if (key === "id" || key === "tableId") continue
        ;(before as Record<string, unknown>)[key] = c[key as keyof Column]
      }
      return updateColumnInTable(s, columnId, (prev) => ({ ...prev, ...patch, id: prev.id }))
    },
    undo: (s) =>
      before ? updateColumnInTable(s, columnId, (prev) => ({ ...prev, ...before })) : s,
  }
}

export function deleteColumn(columnId: ID): SchemaCommand {
  let removed: Column | undefined
  let affectedRelations: Relation[] = []
  return {
    type: "column.delete",
    label: `Delete column`,
    apply: (s) => {
      const t = findTableOfColumn(s, columnId)
      if (!t) return s
      removed = t.columns.find((c) => c.id === columnId)
      affectedRelations = s.relations.filter(
        (r) => r.fromColumnIds.includes(columnId) || r.toColumnIds.includes(columnId)
      )
      const relationIds = new Set(affectedRelations.map((r) => r.id))
      return {
        ...s,
        tables: s.tables.map((table) => {
          if (table.id !== t.id) return table
          return {
            ...table,
            columns: table.columns.filter((c) => c.id !== columnId),
            indexes: table.indexes.map((i) => ({
              ...i,
              columnIds: i.columnIds.filter((id) => id !== columnId),
            })),
          }
        }),
        relations: s.relations.filter((r) => !relationIds.has(r.id)),
      }
    },
    undo: (s) => {
      if (!removed) return s
      let next = updateTableEntity(s, removed.tableId, (prev) => {
        const cols = [...prev.columns]
        cols.splice(Math.min(removed!.position, cols.length), 0, removed!)
        return { ...prev, columns: cols }
      })
      for (const r of affectedRelations) {
        next = {
          ...next,
          relations: [...next.relations, r],
        }
      }
      return next
    },
  }
}

export function reorderColumn(columnId: ID, position: number): SchemaCommand {
  let before = -1
  return {
    type: "column.update",
    label: `Reorder column`,
    apply: (s) => {
      const c = findColumn(s, columnId)
      if (!c) return s
      before = c.position
      return updateColumnInTable(s, columnId, (prev) => ({ ...prev, position }))
    },
    undo: (s) =>
      before >= 0 ? updateColumnInTable(s, columnId, (prev) => ({ ...prev, position: before })) : s,
  }
}

/* ------------------------------ index cmds ------------------------------ */

export function createIndex(index: Index): SchemaCommand {
  return {
    type: "index.create",
    label: `Create index`,
    apply: (s) =>
      updateTableEntity(s, index.tableId, (t) => ({
        ...t,
        indexes: [...t.indexes, index],
      })),
    undo: (s) =>
      updateTableEntity(s, index.tableId, (t) => ({
        ...t,
        indexes: t.indexes.filter((i) => i.id !== index.id),
      })),
  }
}

export function deleteIndex(tableId: ID, indexId: ID): SchemaCommand {
  let removed: Index | undefined
  return {
    type: "index.delete",
    label: `Delete index`,
    apply: (s) => {
      const t = findTable(s, tableId)
      if (!t) return s
      removed = t.indexes.find((i) => i.id === indexId)
      return updateTableEntity(s, tableId, (t) => ({
        ...t,
        indexes: t.indexes.filter((i) => i.id !== indexId),
      }))
    },
    undo: (s) =>
      removed
        ? updateTableEntity(s, tableId, (t) => ({ ...t, indexes: [...t.indexes, removed!] }))
        : s,
  }
}

/* --------------------------- constraint cmds --------------------------- */

export function createConstraint(cc: CheckConstraint): SchemaCommand {
  return {
    type: "constraint.create",
    label: `Add check constraint`,
    apply: (s) =>
      updateTableEntity(s, cc.tableId, (t) => ({
        ...t,
        constraints: [...t.constraints, cc],
      })),
    undo: (s) =>
      updateTableEntity(s, cc.tableId, (t) => ({
        ...t,
        constraints: t.constraints.filter((c) => c.id !== cc.id),
      })),
  }
}

export function deleteConstraint(tableId: ID, constraintId: ID): SchemaCommand {
  let removed: CheckConstraint | undefined
  return {
    type: "constraint.delete",
    label: `Delete check constraint`,
    apply: (s) => {
      const t = findTable(s, tableId)
      if (!t) return s
      removed = t.constraints.find((c) => c.id === constraintId)
      return updateTableEntity(s, tableId, (t) => ({
        ...t,
        constraints: t.constraints.filter((c) => c.id !== constraintId),
      }))
    },
    undo: (s) =>
      removed
        ? updateTableEntity(s, tableId, (t) => ({
            ...t,
            constraints: [...t.constraints, removed!],
          }))
        : s,
  }
}

/* ----------------------------- relation cmds ---------------------------- */

export function createRelation(
  relation: Relation,
  createdColumns: Column[] = []
): SchemaCommand {
  return {
    type: "relation.create",
    label: `Create relation`,
    apply: (s) => {
      let next = { ...s, relations: [...s.relations, relation] }
      for (const col of createdColumns) {
        next = updateTableEntity(next, col.tableId, (t) => ({
          ...t,
          columns: [...t.columns, col],
        }))
      }
      return next
    },
    undo: (s) => {
      let next = {
        ...s,
        relations: s.relations.filter((r) => r.id !== relation.id),
      }
      const createdIds = new Set(createdColumns.map((c) => c.id))
      next = {
        ...next,
        tables: next.tables.map((t) =>
          t.columns.some((c) => createdIds.has(c.id))
            ? { ...t, columns: t.columns.filter((c) => !createdIds.has(c.id)) }
            : t
        ),
      }
      return next
    },
  }
}

export function updateRelation(relationId: ID, patch: Partial<Relation>): SchemaCommand {
  let before: Partial<Relation> | undefined
  return {
    type: "relation.update",
    label: `Update relation`,
    apply: (s) => {
      const r = findRelation(s, relationId)
      if (!r) return s
      before = {}
      for (const key of Object.keys(patch) as (keyof Relation)[]) {
        if (key === "id") continue
        ;(before as Record<string, unknown>)[key] = r[key as keyof Relation]
      }
      return {
        ...s,
        relations: s.relations.map((prev) =>
          prev.id === relationId ? { ...prev, ...patch, id: prev.id } : prev
        ),
      }
    },
    undo: (s) =>
      before
        ? {
            ...s,
            relations: s.relations.map((prev) =>
              prev.id === relationId ? { ...prev, ...before } : prev
            ),
          }
        : s,
  }
}

export function deleteRelation(relationId: ID): SchemaCommand {
  let removed: Relation | undefined
  return {
    type: "relation.delete",
    label: `Delete relation`,
    apply: (s) => {
      removed = findRelation(s, relationId)
      return { ...s, relations: s.relations.filter((r) => r.id !== relationId) }
    },
    undo: (s) => (removed ? { ...s, relations: [...s.relations, removed] } : s),
  }
}

export function reverseRelation(relationId: ID): SchemaCommand {
  return {
    type: "relation.reverse",
    label: `Reverse relation`,
    apply: (s) => ({
      ...s,
      relations: s.relations.map((r) =>
        r.id === relationId ? reversed(r) : r
      ),
    }),
    undo: (s) => ({
      ...s,
      relations: s.relations.map((r) =>
        r.id === relationId ? reversed(r) : r
      ),
    }),
  }
}

function reversed(r: Relation): Relation {
  return {
    ...r,
    fromTableId: r.toTableId,
    toTableId: r.fromTableId,
    fromColumnIds: r.toColumnIds,
    toColumnIds: r.fromColumnIds,
  }
}

/* ------------------------------- note cmds ------------------------------ */

export function createNote(note: Note): SchemaCommand {
  return {
    type: "note.create",
    label: `Create note`,
    apply: (s) => ({ ...s, notes: [...s.notes, note] }),
    undo: (s) => ({ ...s, notes: s.notes.filter((n) => n.id !== note.id) }),
    canvasApply: (c) => ({
      ...c,
      notePositions: { ...c.notePositions, [note.id]: note.position },
    }),
    canvasUndo: (c) => {
      const next = { ...c.notePositions }
      delete next[note.id]
      return { ...c, notePositions: next }
    },
  }
}

export function updateNote(noteId: ID, patch: Partial<Note>): SchemaCommand {
  let before: Partial<Note> | undefined
  return {
    type: "note.update",
    label: `Update note`,
    apply: (s) => {
      const n = findNote(s, noteId)
      if (!n) return s
      before = {}
      for (const key of Object.keys(patch) as (keyof Note)[]) {
        if (key === "id") continue
        ;(before as Record<string, unknown>)[key] = n[key as keyof Note]
      }
      return {
        ...s,
        notes: s.notes.map((prev) =>
          prev.id === noteId ? { ...prev, ...patch, id: prev.id } : prev
        ),
      }
    },
    undo: (s) =>
      before
        ? {
            ...s,
            notes: s.notes.map((prev) =>
              prev.id === noteId ? { ...prev, ...before } : prev
            ),
          }
        : s,
  }
}

export function deleteNote(noteId: ID): SchemaCommand {
  let removed: Note | undefined
  return {
    type: "note.delete",
    label: `Delete note`,
    apply: (s) => {
      removed = findNote(s, noteId)
      return { ...s, notes: s.notes.filter((n) => n.id !== noteId) }
    },
    undo: (s) => (removed ? { ...s, notes: [...s.notes, removed] } : s),
    canvasUndo: (c) => {
      const next = { ...c.notePositions }
      delete next[noteId]
      return { ...c, notePositions: next }
    },
  }
}

/* ------------------------------ chapter cmds ---------------------------- */

export function createChapter(chapter: Chapter): SchemaCommand {
  return {
    type: "chapter.create",
    label: `Create chapter`,
    apply: (s) => ({ ...s, chapters: [...s.chapters, chapter] }),
    undo: (s) => ({ ...s, chapters: s.chapters.filter((c) => c.id !== chapter.id) }),
  }
}

export function updateChapter(chapterId: ID, patch: Partial<Chapter>): SchemaCommand {
  let before: Partial<Chapter> | undefined
  return {
    type: "chapter.update",
    label: `Update chapter`,
    apply: (s) => {
      const ch = findChapter(s, chapterId)
      if (!ch) return s
      before = {}
      for (const key of Object.keys(patch) as (keyof Chapter)[]) {
        if (key === "id") continue
        ;(before as Record<string, unknown>)[key] = ch[key as keyof Chapter]
      }
      return {
        ...s,
        chapters: s.chapters.map((prev) =>
          prev.id === chapterId ? { ...prev, ...patch, id: prev.id } : prev
        ),
      }
    },
    undo: (s) =>
      before
        ? {
            ...s,
            chapters: s.chapters.map((prev) =>
              prev.id === chapterId ? { ...prev, ...before } : prev
            ),
          }
        : s,
  }
}

export function deleteChapter(chapterId: ID): SchemaCommand {
  let removed: Chapter | undefined
  return {
    type: "chapter.delete",
    label: `Delete chapter`,
    apply: (s) => {
      removed = findChapter(s, chapterId)
      return {
        ...s,
        chapters: s.chapters.filter((c) => c.id !== chapterId),
        notes: s.notes.map((n) =>
          n.chapterId === chapterId ? { ...n, chapterId: undefined } : n
        ),
      }
    },
    undo: (s) =>
      removed ? { ...s, chapters: [...s.chapters, removed] } : s,
  }
}

export function setChapterMembers(chapterId: ID, memberIds: ID[]): SchemaCommand {
  let before: ID[] = []
  return {
    type: "chapter.update",
    label: `Update chapter members`,
    apply: (s) => {
      const ch = findChapter(s, chapterId)
      if (!ch) return s
      before = ch.memberIds
      return updateChapterEntity(s, chapterId, (c) => ({ ...c, memberIds }))
    },
    undo: (s) => updateChapterEntity(s, chapterId, (c) => ({ ...c, memberIds: before })),
  }
}

function updateChapterEntity(
  s: DatabaseSchema,
  chapterId: ID,
  fn: (c: Chapter) => Chapter
): DatabaseSchema {
  return {
    ...s,
    chapters: s.chapters.map((c) => (c.id === chapterId ? fn(c) : c)),
  }
}

/* ------------------------------ layout cmds ----------------------------- */

export interface LayoutMove {
  id: ID
  position: { x: number; y: number }
}

export function moveTables(moves: LayoutMove[]): SchemaCommand {
  let before = new Map<string, { x: number; y: number }>()
  return {
    type: "layout.move",
    label: `Move ${moves.length} object${moves.length > 1 ? "s" : ""}`,
    apply: (s) => s,
    undo: (s) => s,
    canvasApply: (c) => {
      before = new Map()
      const tablePositions = { ...c.tablePositions }
      const notePositions = { ...c.notePositions }
      for (const m of moves) {
        const prior = tablePositions[m.id] ?? notePositions[m.id]
        if (prior) before.set(m.id, prior)
        if (m.id in tablePositions) tablePositions[m.id] = m.position
        if (m.id in notePositions) notePositions[m.id] = m.position
      }
      return { ...c, tablePositions, notePositions }
    },
    canvasUndo: (c) => {
      const tablePositions = { ...c.tablePositions }
      const notePositions = { ...c.notePositions }
      for (const m of moves) {
        const prior = before.get(m.id)
        if (!prior) continue
        if (m.id in tablePositions) tablePositions[m.id] = prior
        if (m.id in notePositions) notePositions[m.id] = prior
      }
      return { ...c, tablePositions, notePositions }
    },
  }
}

/* --------------------------- snapshot commands -------------------------- */

export function applySnapshot(next: DatabaseSchema): SchemaCommand {
  let prev: DatabaseSchema | undefined
  return {
    type: "import.replaceAll",
    label: `Replace schema`,
    apply: (s) => {
      prev = s
      return next
    },
    undo: () => prev ?? next,
  }
}

export function clearSchema(): SchemaCommand {
  let prev: DatabaseSchema | undefined
  return {
    type: "template.apply",
    label: `Clear schema`,
    apply: (s) => {
      prev = s
      return emptyLike(s)
    },
    undo: () => prev ?? emptySchema(),
  }
}

export function emptySchema(): DatabaseSchema {
  return emptyLike({
    version: 1,
    tables: [],
    relations: [],
    chapters: [],
    notes: [],
    metadata: {
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  })
}

function emptyLike(s: DatabaseSchema): DatabaseSchema {
  return {
    ...s,
    tables: [],
    relations: [],
    chapters: [],
    notes: [],
    story: undefined,
    metadata: { ...s.metadata, updatedAt: new Date().toISOString() },
  }
}
