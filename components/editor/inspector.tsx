"use client"

import { useState } from "react"
import { useDiagram } from "@/stores/diagram"
import { useEditor } from "@/stores/editor"
import {
  renameTable,
  updateTable,
  deleteTable,
  createColumn,
  updateColumn,
  deleteColumn,
  updateRelation,
  deleteRelation,
  updateNote,
  deleteNote,
  reverseRelation,
} from "@/lib/schema/commands"
import { DATA_TYPES } from "@/config/constants"
import type { Column, FKAction } from "@/lib/schema/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table2,
  KeyRound,
  Link2,
  StickyNote,
  Waypoints,
  Trash2,
  Plus,
  ArrowLeftRight,
} from "lucide-react"
import { cn } from "@/lib/utils"

const FK_ACTIONS: FKAction[] = ["cascade", "restrict", "set-null", "no-action"]

export function Inspector() {
  const surface = useEditor((s) => s.surface)
  const targetId = useEditor((s) => s.surfaceTargetId)
  const closeSurface = useEditor((s) => s.closeSurface)

  if (surface === "none" || !targetId) {
    return (
      <aside className="hidden w-72 shrink-0 flex-col border-l border-border/60 bg-background lg:flex">
        <div className="flex h-11 items-center border-b border-border/60 px-3 text-sm font-medium">
          Inspector
        </div>
        <div className="p-4 text-sm text-muted-foreground">
          Select a table, column, relation or note to edit it. Press Escape to close.
        </div>
      </aside>
    )
  }

  return (
    <aside className="hidden w-72 shrink-0 flex-col border-l border-border/60 bg-background lg:flex">
      <div className="flex h-11 items-center justify-between border-b border-border/60 px-3">
        <span className="text-sm font-medium capitalize">{surface}</span>
        <Button variant="ghost" size="icon-xs" onClick={closeSurface} aria-label="Close inspector">
          <Trash2 className="size-3.5 rotate-45" />
        </Button>
      </div>
      <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto p-3">
        {surface === "table" && <TableInspector key={targetId} tableId={targetId} />}
        {surface === "column" && <ColumnInspector key={targetId} columnId={targetId} />}
        {surface === "relation" && <RelationInspector key={targetId} relationId={targetId} />}
        {surface === "note" && <NoteInspector key={targetId} noteId={targetId} />}
      </div>
    </aside>
  )
}

function TableInspector({ tableId }: { tableId: string }) {
  const schema = useDiagram((s) => s.schema)
  const execute = useDiagram((s) => s.execute)
  const executeAndToast = useDiagram((s) => s.executeAndToast)
  const table = schema.tables.find((t) => t.id === tableId)
  const [name, setName] = useState(table?.name ?? "")
  const [description, setDescription] = useState(table?.description ?? "")
  const [schemaName, setSchemaName] = useState(table?.schema ?? "")

  if (!table) return <p className="text-sm text-muted-foreground">Table not found.</p>

  return (
    <>
      <div className="flex items-center gap-2">
        <Table2 className="size-4 text-ql-accent" />
        <span className="text-sm font-semibold">{table.name}</span>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="t-name">Name</Label>
        <Input
          id="t-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => {
            if (name !== table.name) execute(renameTable(table.id, name.trim() || table.name))
          }}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="t-schema">Schema</Label>
        <Input
          id="t-schema"
          value={schemaName}
          onChange={(e) => setSchemaName(e.target.value)}
          onBlur={() => {
            if (schemaName !== (table.schema ?? "")) {
              execute(updateTable(table.id, { schema: schemaName.trim() || undefined }))
            }
          }}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="t-desc">Description</Label>
        <Textarea
          id="t-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          onBlur={() => {
            if (description !== (table.description ?? "")) {
              execute(updateTable(table.id, { description: description.trim() || undefined }))
            }
          }}
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground">
            Columns ({table.columns.length})
          </span>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => executeAndToast(createColumn(table.id, { name: `column_${table.columns.length + 1}` }))}
          >
            <Plus />
            Add
          </Button>
        </div>
        <ul className="space-y-1">
          {table.columns.map((c) => (
            <li key={c.id} className="flex items-center gap-2 rounded-md border border-border px-2 py-1.5">
              {c.primaryKey ? (
                <KeyRound className="size-3 text-amber-500" />
              ) : c.foreignKey ? (
                <Link2 className="size-3 text-ql-accent" />
              ) : (
                <span className="size-3" />
              )}
              <span className="min-w-0 flex-1 truncate font-mono text-xs">{c.name}</span>
              <span className="text-[0.65rem] text-muted-foreground">{c.dataType}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-2 border-t border-border/60 pt-3">
        <Button
          variant="destructive"
          size="sm"
          className="w-full"
          onClick={() => {
            executeAndToast(deleteTable(table.id))
          }}
        >
          <Trash2 />
          Delete table
        </Button>
      </div>
    </>
  )
}

function ColumnInspector({ columnId }: { columnId: string }) {
  const schema = useDiagram((s) => s.schema)
  const execute = useDiagram((s) => s.execute)
  const executeAndToast = useDiagram((s) => s.executeAndToast)
  const table = schema.tables.find((t) => t.columns.some((c) => c.id === columnId))
  const column = table?.columns.find((c) => c.id === columnId)
  const [name, setName] = useState(column?.name ?? "")
  const [dataType, setDataType] = useState(column?.dataType ?? "text")
  const [comment, setComment] = useState(column?.comment ?? "")

  if (!column || !table) return <p className="text-sm text-muted-foreground">Column not found.</p>

  const toggle = (patch: Partial<Column>) => () => execute(updateColumn(column.id, patch))

  return (
    <>
      <div className="flex items-center gap-2">
        <KeyRound className={cn("size-4", column.primaryKey ? "text-amber-500" : "text-muted-foreground")} />
        <span className="font-mono text-sm font-semibold">{column.name}</span>
      </div>
      <p className="text-xs text-muted-foreground">in {table.name}</p>

      <div className="space-y-1.5">
        <Label htmlFor="c-name">Name</Label>
        <Input
          id="c-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => {
            if (name.trim() && name !== column.name) execute(updateColumn(column.id, { name: name.trim() }))
          }}
        />
      </div>

      <div className="space-y-1.5">
        <Label>Data type</Label>
        <Select
          value={DATA_TYPES.includes(dataType as never) ? dataType : "text"}
          onValueChange={(v) => {
            const next = v ?? "text"
            setDataType(next)
            execute(updateColumn(column.id, { dataType: next }))
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            {DATA_TYPES.map((d) => (
              <SelectItem key={d} value={d}>
                {d}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <ToggleRow label="Primary key" checked={column.primaryKey} onChange={toggle({ primaryKey: !column.primaryKey })} />
        <ToggleRow label="Unique" checked={column.unique} onChange={toggle({ unique: !column.unique })} />
        <ToggleRow label="Not null" checked={!column.nullable} onChange={toggle({ nullable: column.nullable })} />
        <ToggleRow label="Auto inc" checked={!!column.autoIncrement} onChange={toggle({ autoIncrement: !column.autoIncrement })} />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="c-default">Default</Label>
        <Input
          id="c-default"
          value={column.default ?? ""}
          onChange={() => {}}
          onBlur={(e) => execute(updateColumn(column.id, { default: e.target.value.trim() || undefined }))}
          placeholder="now()"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="c-comment">Comment</Label>
        <Textarea
          id="c-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          onBlur={() => {
            if (comment !== (column.comment ?? "")) {
              execute(updateColumn(column.id, { comment: comment.trim() || undefined }))
            }
          }}
        />
      </div>

      <Button
        variant="destructive"
        size="sm"
        className="w-full"
        onClick={() => executeAndToast(deleteColumn(column.id))}
      >
        <Trash2 />
        Delete column
      </Button>
    </>
  )
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: () => void
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      className={cn(
        "flex items-center justify-between rounded-md border border-border px-2 py-1.5 text-xs",
        checked && "border-ql-accent/60 bg-ql-accent/10"
      )}
    >
      <span>{label}</span>
      <span
        className={cn(
          "relative h-3.5 w-6 rounded-full transition-colors",
          checked ? "bg-ql-accent" : "bg-muted"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-2.5 rounded-full bg-white transition-transform",
            checked ? "translate-x-3" : "translate-x-0.5"
          )}
        />
      </span>
    </button>
  )
}

function RelationInspector({ relationId }: { relationId: string }) {
  const schema = useDiagram((s) => s.schema)
  const execute = useDiagram((s) => s.execute)
  const executeAndToast = useDiagram((s) => s.executeAndToast)
  const relation = schema.relations.find((r) => r.id === relationId)
  const from = schema.tables.find((t) => t.id === relation?.fromTableId)
  const to = schema.tables.find((t) => t.id === relation?.toTableId)

  if (!relation) return <p className="text-sm text-muted-foreground">Relation not found.</p>

  const setLabel = (label: string) => execute(updateRelation(relation.id, { label: label || undefined }))

  return (
    <>
      <div className="flex items-center gap-2">
        <Waypoints className="size-4 text-ql-accent" />
        <span className="text-sm font-semibold">
          {from?.name ?? "?"} → {to?.name ?? "?"}
        </span>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="r-label">Label</Label>
        <Input
          id="r-label"
          defaultValue={relation.label ?? ""}
          onBlur={(e) => setLabel(e.target.value)}
          placeholder="has"
        />
      </div>

      <div className="space-y-1.5">
        <Label>Cardinality</Label>
        <Select value={relation.cardinality} onValueChange={(v) => execute(updateRelation(relation.id, { cardinality: v as never }))}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(["1:1", "1:N", "N:M"] as const).map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label>On delete</Label>
        <Select value={relation.onDelete ?? "no-action"} onValueChange={(v) => execute(updateRelation(relation.id, { onDelete: v as FKAction }))}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FK_ACTIONS.map((a) => (
              <SelectItem key={a} value={a}>
                {a}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <ToggleRow label="Optional" checked={!!relation.optional} onChange={() => execute(updateRelation(relation.id, { optional: !relation.optional }))} />

      <Button variant="outline" size="sm" className="w-full" onClick={() => executeAndToast(reverseRelation(relation.id))}>
        <ArrowLeftRight />
        Reverse relation
      </Button>

      <Button variant="destructive" size="sm" className="w-full" onClick={() => executeAndToast(deleteRelation(relation.id))}>
        <Trash2 />
        Delete relation
      </Button>
    </>
  )
}

function NoteInspector({ noteId }: { noteId: string }) {
  const schema = useDiagram((s) => s.schema)
  const execute = useDiagram((s) => s.execute)
  const executeAndToast = useDiagram((s) => s.executeAndToast)
  const note = schema.notes.find((n) => n.id === noteId)
  const [text, setText] = useState(note?.text ?? "")

  if (!note) return <p className="text-sm text-muted-foreground">Note not found.</p>

  return (
    <>
      <div className="flex items-center gap-2">
        <StickyNote className="size-4 text-amber-500" />
        <span className="text-sm font-semibold">Note</span>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="n-text">Text</Label>
        <Textarea
          id="n-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={() => {
            if (text !== note.text) execute(updateNote(note.id, { text }))
          }}
        />
      </div>
      <Button variant="destructive" size="sm" className="w-full" onClick={() => executeAndToast(deleteNote(note.id))}>
        <Trash2 />
        Delete note
      </Button>
    </>
  )
}
