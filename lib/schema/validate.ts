import type {
  DatabaseSchema,
  Column,
  ID,
} from "@/lib/schema/types"
import {
  findTable,
  findColumn,
  createColumn,
  updateColumn,
  type SchemaCommand,
} from "@/lib/schema/commands"
import { DATA_TYPES } from "@/config/constants"

export type Severity = "error" | "warning" | "info"

export interface SchemaIssue {
  id: string
  severity: Severity
  code: string
  message: string
  objectType: "table" | "column" | "relation" | "note" | "schema"
  objectId?: ID
  fixable: boolean
  fix?: () => SchemaCommand
}

const SNAKE_CASE = /^[a-z][a-z0-9_]*$/

export function checkSchema(schema: DatabaseSchema): SchemaIssue[] {
  const issues: SchemaIssue[] = []
  const seenTables = new Map<string, ID>()
  const seenColumns = new Map<string, ID>()

  for (const t of schema.tables) {
    if (seenTables.has(t.name)) {
      issues.push({
        id: `dup-table-${t.id}`,
        severity: "error",
        code: "DUPLICATE_TABLE_NAME",
        message: `The table name “${t.name}” is used more than once.`,
        objectType: "table",
        objectId: t.id,
        fixable: false,
      })
    } else {
      seenTables.set(t.name, t.id)
    }

    if (!SNAKE_CASE.test(t.name)) {
      issues.push({
        id: `snake-table-${t.id}`,
        severity: "warning",
        code: "NON_SNAKE_TABLE",
        message: `“${t.name}” isn't snake_case. SQL export will emit a warning.`,
        objectType: "table",
        objectId: t.id,
        fixable: false,
      })
    }

    if (t.columns.length === 0) {
      issues.push({
        id: `empty-table-${t.id}`,
        severity: "warning",
        code: "TABLE_NO_COLUMNS",
        message: `Table “${t.name}” has no columns.`,
        objectType: "table",
        objectId: t.id,
        fixable: false,
      })
    } else if (!t.columns.some((c) => c.primaryKey)) {
      issues.push({
        id: `no-pk-${t.id}`,
        severity: "warning",
        code: "TABLE_NO_PRIMARY_KEY",
        message: `Table “${t.name}” has no primary key.`,
        objectType: "table",
        objectId: t.id,
        fixable: true,
        fix: () => {
          const first = t.columns[0]
          if (!first)
            return createColumn(t.id, {
              name: "id",
              dataType: "uuid",
              primaryKey: true,
            })
          return updateColumn(first.id, { primaryKey: true })
        },
      })
    }

    for (const c of t.columns) {
      const key = `${t.name}.${c.name}`
      if (seenColumns.has(key)) {
        issues.push({
          id: `dup-col-${c.id}`,
          severity: "error",
          code: "DUPLICATE_COLUMN_NAME",
          message: `Column “${c.name}” appears twice in table “${t.name}”.`,
          objectType: "column",
          objectId: c.id,
          fixable: false,
        })
      } else {
        seenColumns.set(key, c.id)
      }

      if (c.dataType.startsWith("enum") && (!c.enumValues || c.enumValues.length === 0)) {
        issues.push({
          id: `enum-${c.id}`,
          severity: "warning",
          code: "ENUM_NO_VALUES",
          message: `Enum column “${c.name}” has no values defined.`,
          objectType: "column",
          objectId: c.id,
          fixable: false,
        })
      }

      if (!isKnownType(c.dataType)) {
        issues.push({
          id: `type-${c.id}`,
          severity: "warning",
          code: "UNKNOWN_TYPE",
          message: `Data type “${c.dataType}” isn't in the canonical list.`,
          objectType: "column",
          objectId: c.id,
          fixable: false,
        })
      }

      if (c.foreignKey && !hasRelationForColumn(schema, c.id)) {
        issues.push({
          id: `orphan-fk-${c.id}`,
          severity: "warning",
          code: "ORPHAN_FK",
          message: `Column “${c.name}” declares a foreign key but no relation uses it.`,
          objectType: "column",
          objectId: c.id,
          fixable: false,
        })
      }
    }
  }

  for (const r of schema.relations) {
    const from = findTable(schema, r.fromTableId)
    const to = findTable(schema, r.toTableId)
    if (!from || !to) {
      issues.push({
        id: `rel-missing-${r.id}`,
        severity: "error",
        code: "RELATION_MISSING_TABLE",
        message: "A relation references a table that no longer exists.",
        objectType: "relation",
        objectId: r.id,
        fixable: false,
      })
      continue
    }
    const fromCols = r.fromColumnIds.map((id) => findColumn(schema, id))
    const toCols = r.toColumnIds.map((id) => findColumn(schema, id))
    if (fromCols.some((c) => !c) || toCols.some((c) => !c)) {
      issues.push({
        id: `rel-missing-col-${r.id}`,
        severity: "error",
        code: "RELATION_MISSING_COLUMN",
        message: `A relation between “${from.name}” and “${to.name}” references a deleted column.`,
        objectType: "relation",
        objectId: r.id,
        fixable: false,
      })
    } else {
      const toOk = toCols.filter(Boolean) as Column[]
      const uniqueSet = toOk.every((c) => c.primaryKey || c.unique)
      if (!uniqueSet) {
        issues.push({
          id: `rel-non-unique-${r.id}`,
          severity: "warning",
          code: "RELATION_NON_UNIQUE_TARGET",
          message: `“${to.name}” targets columns that aren't a unique/PK set.`,
          objectType: "relation",
          objectId: r.id,
          fixable: false,
        })
      }
      for (let i = 0; i < fromCols.length; i++) {
        const a = fromCols[i]
        const b = toCols[i]
        if (a && b && !typesCompatible(a.dataType, b.dataType)) {
          issues.push({
            id: `rel-type-${r.id}-${i}`,
            severity: "warning",
            code: "RELATION_TYPE_MISMATCH",
            message: `Type mismatch: “${a.name}” (${a.dataType}) → “${b.name}” (${b.dataType}).`,
            objectType: "relation",
            objectId: r.id,
            fixable: false,
          })
        }
      }
    }
  }

  const cycles = findRelationCycles(schema)
  for (const cycle of cycles) {
    issues.push({
      id: `cycle-${cycle.join("-")}`,
      severity: "info",
      code: "RELATION_CYCLE",
      message: `Tables ${cycle.map((id) => findTable(schema, id)?.name ?? id).join(" → ")} form a cycle. This is allowed but worth a look.`,
      objectType: "relation",
      fixable: false,
    })
  }

  return issues
}

export function isKnownType(dataType: string): boolean {
  const base = dataType.replace(/\(.*\)/, "")
  return DATA_TYPES.some((d) => d === base || d.startsWith(`${base}(`))
}

export function typesCompatible(a: string, b: string): boolean {
  const baseA = a.replace(/\(.*\)/, "").toLowerCase()
  const baseB = b.replace(/\(.*\)/, "").toLowerCase()
  if (baseA === baseB) return true
  const numeric = new Set(["int", "bigint", "smallint", "serial", "bigserial", "numeric", "real", "double"])
  const texty = new Set(["text", "varchar", "char", "uuid"])
  if (numeric.has(baseA) && numeric.has(baseB)) return true
  if (texty.has(baseA) && texty.has(baseB)) return true
  return false
}

function hasRelationForColumn(schema: DatabaseSchema, columnId: ID): boolean {
  return schema.relations.some(
    (r) => r.fromColumnIds.includes(columnId) || r.toColumnIds.includes(columnId)
  )
}

export function findRelationCycles(schema: DatabaseSchema): ID[][] {
  const graph = new Map<ID, ID[]>()
  for (const r of schema.relations) {
    if (!graph.has(r.fromTableId)) graph.set(r.fromTableId, [])
    graph.get(r.fromTableId)!.push(r.toTableId)
  }
  const cycles: ID[][] = []
  const visiting = new Set<ID>()
  const visited = new Set<ID>()
  const path: ID[] = []

  function dfs(node: ID) {
    if (visiting.has(node)) {
      const start = path.indexOf(node)
      if (start >= 0) {
        const cycle = [...path.slice(start), node]
        if (!cycles.some((c) => c.length === cycle.length && c.join(",") === [...cycle].sort().join(","))) {
          cycles.push(cycle)
        }
      }
      return
    }
    if (visited.has(node)) return
    visiting.add(node)
    path.push(node)
    for (const next of graph.get(node) ?? []) dfs(next)
    path.pop()
    visiting.delete(node)
    visited.add(node)
  }

  for (const node of schema.tables.map((t) => t.id)) dfs(node)
  return cycles
}
