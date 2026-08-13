import type {
  DatabaseSchema,
  Table,
  Column,
  Relation,
  Chapter,
  Note,
  ID,
} from "@/lib/schema/types"

export interface ColumnChange {
  columnId: ID
  name: string
  changes: string[]
}

export interface TableDiff {
  tableId: ID
  name: string
  changed: boolean
  columnAdded: Column[]
  columnRemoved: Column[]
  columnChanged: ColumnChange[]
}

export interface RelationDiff {
  relationId: ID
  kind: "added" | "removed" | "changed"
  name: string
  changes?: string[]
}

export interface SchemaDiff {
  tablesAdded: Table[]
  tablesRemoved: Table[]
  tablesChanged: TableDiff[]
  relations: RelationDiff[]
  notesAdded: Note[]
  notesRemoved: Note[]
  chaptersAdded: Chapter[]
  chaptersRemoved: Chapter[]
  summary: string[]
}

function columnChanges(a: Column | undefined, b: Column): string[] {
  if (!a) return ["added"]
  const out: string[] = []
  const keys = [
    "name",
    "dataType",
    "nullable",
    "primaryKey",
    "unique",
    "default",
    "autoIncrement",
  ] as const
  for (const k of keys) {
    if (a[k] !== b[k]) out.push(k)
  }
  return out
}

export function diffSchemas(a: DatabaseSchema, b: DatabaseSchema): SchemaDiff {
  const diff: SchemaDiff = {
    tablesAdded: [],
    tablesRemoved: [],
    tablesChanged: [],
    relations: [],
    notesAdded: [],
    notesRemoved: [],
    chaptersAdded: [],
    chaptersRemoved: [],
    summary: [],
  }

  const bTableIds = new Set(b.tables.map((t) => t.id))
  const bColById = new Map<ID, Column>()
  for (const t of b.tables) for (const c of t.columns) bColById.set(c.id, c)
  const bColByTable = new Map<ID, Map<string, Column>>()
  for (const t of b.tables) {
    bColByTable.set(t.id, new Map(t.columns.map((c) => [c.id, c])))
  }

  for (const t of a.tables) {
    if (!bTableIds.has(t.id)) {
      diff.tablesRemoved.push(t)
      diff.summary.push(`Removed table ${t.name}`)
    }
  }

  for (const t of b.tables) {
    const old = a.tables.find((x) => x.id === t.id)
    if (!old) {
      diff.tablesAdded.push(t)
      diff.summary.push(`Added table ${t.name}`)
      continue
    }
    const oldCols = new Map(old.columns.map((c) => [c.id, c]))
    const added = t.columns.filter((c) => !oldCols.has(c.id))
    const removed = old.columns.filter((c) => !bColByTable.get(t.id)?.has(c.id))
    const changed: ColumnChange[] = []
    for (const c of t.columns) {
      const prev = oldCols.get(c.id)
      const changes = columnChanges(prev, c)
      if (changes.length) changed.push({ columnId: c.id, name: c.name, changes })
    }
    const tableDiff: TableDiff = {
      tableId: t.id,
      name: t.name,
      changed: added.length > 0 || removed.length > 0 || changed.length > 0 || old.name !== t.name,
      columnAdded: added,
      columnRemoved: removed,
      columnChanged: changed,
    }
    if (tableDiff.changed) {
      diff.tablesChanged.push(tableDiff)
      if (added.length) diff.summary.push(`Added ${added.length} column${added.length > 1 ? "s" : ""} to ${t.name}`)
      if (removed.length) diff.summary.push(`Removed ${removed.length} column${removed.length > 1 ? "s" : ""} from ${t.name}`)
    }
  }

  const bRel = new Map(b.relations.map((r) => [r.id, r]))
  for (const r of a.relations) {
    const next = bRel.get(r.id)
    if (!next) {
      diff.relations.push({ relationId: r.id, kind: "removed", name: r.label ?? relationLabel(a, r) })
      diff.summary.push(`Removed relation ${r.label ?? relationLabel(a, r)}`)
    }
  }
  for (const r of b.relations) {
    const prev = a.relations.find((x) => x.id === r.id)
    if (!prev) {
      diff.relations.push({ relationId: r.id, kind: "added", name: r.label ?? relationLabel(b, r) })
      diff.summary.push(`Added relation ${r.label ?? relationLabel(b, r)}`)
    } else {
      const changes: string[] = []
      if (prev.cardinality !== r.cardinality) changes.push(`cardinality ${prev.cardinality} → ${r.cardinality}`)
      if (prev.optional !== r.optional) changes.push("optionality")
      if (prev.onDelete !== r.onDelete) changes.push(`onDelete ${prev.onDelete} → ${r.onDelete}`)
      if (changes.length) {
        diff.relations.push({ relationId: r.id, kind: "changed", name: r.label ?? relationLabel(b, r), changes })
        diff.summary.push(`Changed relation ${r.label ?? relationLabel(b, r)}`)
      }
    }
  }

  const bNotes = new Map(b.notes.map((n) => [n.id, n]))
  diff.notesRemoved = a.notes.filter((n) => !bNotes.has(n.id))
  diff.notesAdded = b.notes.filter((n) => !a.notes.some((x) => x.id === n.id))
  const bChapters = new Map(b.chapters.map((c) => [c.id, c]))
  diff.chaptersRemoved = a.chapters.filter((c) => !bChapters.has(c.id))
  diff.chaptersAdded = b.chapters.filter((c) => !a.chapters.some((x) => x.id === c.id))

  return diff
}

function relationLabel(s: DatabaseSchema, r: Relation): string {
  const from = s.tables.find((t) => t.id === r.fromTableId)?.name
  const to = s.tables.find((t) => t.id === r.toTableId)?.name
  return `${from ?? "?"} → ${to ?? "?"}`
}

export function diffSummaryLines(diff: SchemaDiff): string[] {
  return diff.summary.length ? diff.summary : ["No structural changes."]
}
