"use client"

import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { api } from "@/lib/api/mock"
import { useDiagram } from "@/stores/diagram"
import { applySnapshot } from "@/lib/schema/commands"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FlaskConical, Copy, CheckCircle2, Download } from "lucide-react"
import { toastSuccess, toastError } from "@/stores/ui"

const SAMPLE_SQL = `-- Paste CREATE TABLE statements to import
CREATE TABLE customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email varchar(255) NOT NULL UNIQUE,
  name varchar(120) NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  total numeric(10,2) NOT NULL,
  status text DEFAULT 'pending'
);`

export function DataLabPanel() {
  const schema = useDiagram((s) => s.schema)
  const dialect = useDiagram((s) => s.dialect)
  const executeAndToast = useDiagram((s) => s.executeAndToast)
  const [sql, setSql] = useState(SAMPLE_SQL)
  const [copied, setCopied] = useState(false)

  const importSql = useMutation({
    mutationFn: () => api.sql.import(sql, dialect as never),
    onSuccess: (res) => {
      executeAndToast(
        applySnapshot(res.schema),
        `Imported ${res.preview.tables.length} tables`
      )
      toastSuccess(
        "Schema imported",
        `${res.preview.tables.length} tables · ${res.preview.columns} columns · ${res.preview.relations} relations`
      )
      if (res.warnings.length) toastError("Import warnings", res.warnings[0])
    },
    onError: (e) => toastError("Import failed", e.message),
  })

  const exportSql = useMutation({
    mutationFn: () => api.sql.export(schema, dialect as never),
    onSuccess: (text) => {
      navigator.clipboard?.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    },
  })

  return (
    <div className="flex h-full w-full max-w-2xl flex-col">
      <div className="flex items-center gap-3 border-b border-border/60 bg-background/80 p-4">
        <FlaskConical className="size-5 text-ql-accent" />
        <div>
          <h2 className="font-semibold">Data Lab</h2>
          <p className="text-xs text-muted-foreground">
            Try SQL against your schema. Imports replace the canvas — you can always undo.
          </p>
        </div>
      </div>

      <Tabs defaultValue="import" className="flex flex-1 flex-col">
        <TabsList className="mx-4 mt-3 w-fit">
          <TabsTrigger value="import">Import SQL</TabsTrigger>
          <TabsTrigger value="export">Export</TabsTrigger>
        </TabsList>
        <div className="flex-1 p-4">
          <div className="flex h-full flex-col gap-3">
            <Textarea
              value={sql}
              onChange={(e) => setSql(e.target.value)}
              className="flex-1 font-mono text-xs"
              spellCheck={false}
            />
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                Dialect: <span className="font-mono">{dialect}</span>
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => setSql(SAMPLE_SQL)}>
                  Reset sample
                </Button>
                <Button size="sm" onClick={() => importSql.mutate()} disabled={importSql.isPending}>
                  {importSql.isPending ? "Parsing…" : "Import & replace"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Tabs>

      <div className="border-t border-border/60 p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            {schema.tables.length} tables · {schema.relations.length} relations
          </p>
          <Button variant="outline" size="sm" onClick={() => exportSql.mutate()} disabled={exportSql.isPending}>
            {copied ? <CheckCircle2 className="text-emerald-500" /> : <Copy />}
            {copied ? "Copied" : "Copy SQL"}
            <Download className="ml-1 size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}
