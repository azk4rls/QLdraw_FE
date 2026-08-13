"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api/mock"
import { useDiagram } from "@/stores/diagram"
import { Button } from "@/components/ui/button"
import { Clock, RotateCcw, User } from "lucide-react"
import { timeAgo } from "@/components/projects/project-card"
import { toastSuccess } from "@/stores/ui"

export function TimeMachinePanel() {
  const diagramId = useDiagram((s) => s.id)
  const revision = useDiagram((s) => s.revision)
  const queryClient = useQueryClient()

  const versions = useQuery({
    queryKey: ["versions", diagramId],
    queryFn: () => api.versions.list(diagramId),
    enabled: !!diagramId,
  })

  const restore = useMutation({
    mutationFn: (versionId: string) => api.versions.restore(diagramId, versionId),
    onSuccess: (detail) => {
      useDiagram.getState().load(detail)
      toastSuccess("Rewound to revision", `Now at r${detail.revision}.`, true)
      queryClient.invalidateQueries({ queryKey: ["versions", diagramId] })
    },
  })

  return (
    <div className="flex h-full w-full max-w-2xl flex-col">
      <div className="flex items-center gap-3 border-b border-border/60 bg-background/80 p-4">
        <Clock className="size-5 text-ql-accent" />
        <div>
          <h2 className="font-semibold">Time Machine</h2>
          <p className="text-xs text-muted-foreground">
            Every change becomes a version you can rewind to. You&apos;re at revision r{revision}.
          </p>
        </div>
      </div>

      <div className="no-scrollbar flex-1 space-y-2 overflow-y-auto p-4">
        {(versions.data ?? []).length === 0 ? (
          <div className="py-12 text-center text-sm text-muted-foreground">
            No versions yet — make a change and it will appear here.
          </div>
        ) : (
          versions.data!.map((v) => (
            <div key={v.id} className="rounded-lg border border-border bg-card p-3">
              <div className="flex items-center gap-2">
                <User className="size-3.5 text-muted-foreground" />
                <span className="text-sm font-medium">{v.actorName}</span>
                <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.65rem]">r{v.revision}</span>
                <span className="ml-auto text-xs text-muted-foreground">{timeAgo(v.createdAt)}</span>
              </div>
              <p className="mt-1.5 text-sm">{v.message ?? v.action}</p>
              {v.diffSummary.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {v.diffSummary.map((d, i) => (
                    <li key={i} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span className="size-1 rounded-full bg-ql-accent" />
                      {d}
                    </li>
                  ))}
                </ul>
              )}
              <Button
                variant="outline"
                size="xs"
                className="mt-2"
                onClick={() => restore.mutate(v.id)}
                disabled={restore.isPending}
              >
                <RotateCcw />
                Restore to this version
              </Button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
