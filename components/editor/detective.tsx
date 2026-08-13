"use client"

import { useMemo } from "react"
import { useDiagram } from "@/stores/diagram"
import { checkSchema, type SchemaIssue } from "@/lib/schema/validate"
import { Button } from "@/components/ui/button"
import { Mascot } from "@/components/mascot/mascot"
import { Sparkles, TriangleAlert, Info, XCircle } from "lucide-react"
import { cn } from "@/lib/utils"

const SEVERITY_ICON = {
  error: XCircle,
  warning: TriangleAlert,
  info: Info,
} as const

export function DetectivePanel() {
  const schema = useDiagram((s) => s.schema)
  const executeAndToast = useDiagram((s) => s.executeAndToast)

  const issues = useMemo(() => checkSchema(schema), [schema])
  const counts = useMemo(() => {
    const c = { error: 0, warning: 0, info: 0 }
    for (const i of issues) c[i.severity]++
    return c
  }, [issues])

  const fixable = issues.filter((i) => i.fixable && i.fix)

  return (
    <div className="flex h-full w-full max-w-2xl flex-col">
      <div className="flex items-center gap-3 border-b border-border/60 bg-background/80 p-4">
        <Mascot mood={issues.some((i) => i.severity === "error") ? "error" : "thinking"} className="size-10 text-ql-accent" />
        <div>
          <h2 className="font-semibold">Schema Detective</h2>
          <p className="text-xs text-muted-foreground">
            {issues.length === 0
              ? "No issues — this schema is squeaky clean."
              : `${issues.length} finding${issues.length > 1 ? "s" : ""} across ${schema.tables.length} tables.`}
          </p>
        </div>
        <div className="ml-auto flex gap-1.5 text-xs">
          <span className="rounded bg-destructive/10 px-1.5 py-0.5 text-destructive">{counts.error} err</span>
          <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-amber-600">{counts.warning} warn</span>
          <span className="rounded bg-muted px-1.5 py-0.5 text-muted-foreground">{counts.info} info</span>
        </div>
      </div>

      {fixable.length > 0 && (
        <div className="border-b border-border/60 bg-ql-accent/5 p-3">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-ql-accent">
            <Sparkles className="size-3.5" />
            Quick fixes available
          </p>
          <div className="flex flex-wrap gap-2">
            {fixable.slice(0, 4).map((i) => (
              <Button
                key={i.id}
                size="xs"
                variant="outline"
                onClick={() => i.fix && executeAndToast(i.fix(), `Fixed: ${i.code}`)}
              >
                {i.message.length > 40 ? i.message.slice(0, 40) + "…" : i.message}
              </Button>
            ))}
          </div>
        </div>
      )}

      <div className="no-scrollbar flex-1 space-y-2 overflow-y-auto p-4">
        {issues.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <Mascot mood="happy" className="size-16 text-ql-accent" />
            <p className="max-w-xs text-sm text-muted-foreground">
              QLdraw is satisfied. Every relation targets a unique key and every table has a primary key.
            </p>
          </div>
        ) : (
          issues.map((i) => (
            <IssueRow key={i.id} issue={i} onFix={() => i.fix && executeAndToast(i.fix(), `Fixed: ${i.code}`)} />
          ))
        )}
      </div>
    </div>
  )
}

function IssueRow({ issue, onFix }: { issue: SchemaIssue; onFix: () => void }) {
  const Icon = SEVERITY_ICON[issue.severity]
  return (
    <div
      className={cn(
        "flex items-start gap-2.5 rounded-lg border p-3",
        issue.severity === "error" && "border-destructive/30 bg-destructive/5",
        issue.severity === "warning" && "border-amber-500/30 bg-amber-500/5",
        issue.severity === "info" && "border-border bg-card"
      )}
    >
      <Icon
        className={cn(
          "mt-0.5 size-4 shrink-0",
          issue.severity === "error" && "text-destructive",
          issue.severity === "warning" && "text-amber-500",
          issue.severity === "info" && "text-muted-foreground"
        )}
      />
      <div className="min-w-0 flex-1">
        <p className="text-sm">{issue.message}</p>
        <p className="mt-0.5 font-mono text-[0.65rem] text-muted-foreground">{issue.code}</p>
      </div>
      {issue.fixable && issue.fix && (
        <Button variant="outline" size="xs" onClick={onFix}>
          Fix
        </Button>
      )}
    </div>
  )
}
