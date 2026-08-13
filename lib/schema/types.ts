export type ID = string

export type Dialect = "postgresql" | "mysql" | "sqlite"

export type FKAction = "cascade" | "restrict" | "set-null" | "no-action"

export type Cardinality = "1:1" | "1:N" | "N:M"

export interface DatabaseSchema {
  version: number
  dialect?: Dialect
  tables: Table[]
  relations: Relation[]
  chapters: Chapter[]
  story?: Story
  notes: Note[]
  metadata: { createdAt: string; updatedAt: string }
}

export interface Table {
  id: ID
  name: string
  schema?: string
  description?: string
  columns: Column[]
  indexes: Index[]
  constraints: CheckConstraint[]
  isView?: boolean
}

export interface Column {
  id: ID
  tableId: ID
  name: string
  dataType: string
  nullable: boolean
  primaryKey: boolean
  unique: boolean
  default?: string
  autoIncrement?: boolean
  comment?: string
  foreignKey?: {
    tableId: ID
    columnId: ID
    onDelete?: FKAction
    onUpdate?: FKAction
  }
  enumValues?: string[]
  isGenerated?: boolean
  position: number
}

export interface Relation {
  id: ID
  name?: string
  fromTableId: ID
  fromColumnIds: ID[]
  toTableId: ID
  toColumnIds: ID[]
  cardinality: Cardinality
  identifying: boolean
  optional: boolean
  onDelete?: FKAction
  onUpdate?: FKAction
  label?: string
  color?: string
  hidden?: boolean
}

export interface Index {
  id: ID
  tableId: ID
  name?: string
  columnIds: ID[]
  unique: boolean
  method?: "btree" | "hash" | "gin" | "gist" | "brin"
}

export interface CheckConstraint {
  id: ID
  tableId: ID
  name?: string
  expression: string
}

export interface Chapter {
  id: ID
  title: string
  description?: string
  accent?: string
  icon?: string
  order: number
  memberIds: ID[]
}

export interface Note {
  id: ID
  text: string
  position: { x: number; y: number }
  width: number
  height: number
  color?: string
  chapterId?: ID
}

export interface Story {
  steps: StoryStep[]
}

export interface StoryStep {
  id: ID
  title: string
  body: string
  notes?: string
  focusTableIds: ID[]
  highlightRelationIds: ID[]
  order: number
}
