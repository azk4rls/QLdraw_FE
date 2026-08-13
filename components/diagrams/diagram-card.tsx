"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api/mock"
import type { DiagramSummary } from "@/lib/api/types"
import { Button } from "@/components/ui/button"
import { Star, Table2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { timeAgo } from "@/components/projects/project-card"

export function DiagramCard({
  diagram,
  showProject = true,
}: {
  diagram: DiagramSummary
  showProject?: boolean
}) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const fav = useMutation({
    mutationFn: () => api.diagrams.toggleFavorite(diagram.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["diagrams"] })
    },
  })

  return (
    <div
      className="group flex cursor-pointer flex-col gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-ql-accent/40"
      onClick={() => router.push(`/diagram/${diagram.id}`)}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-muted p-1.5">
            <Table2 className="size-4 text-ql-accent" />
          </span>
          <div className="min-w-0">
            <h3 className="truncate font-semibold">{diagram.name}</h3>
            {showProject && (
              <p className="truncate text-xs text-muted-foreground">
                {diagram.projectName} · {diagram.workspaceName}
              </p>
            )}
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label="Favorite"
          onClick={(e) => {
            e.stopPropagation()
            fav.mutate()
          }}
        >
          <Star className={cn("size-4", diagram.favorite && "fill-amber-400 text-amber-400")} />
        </Button>
      </div>
      {diagram.description && (
        <p className="line-clamp-2 text-sm text-muted-foreground">{diagram.description}</p>
      )}
      <div className="mt-auto flex items-center justify-between pt-1 text-xs text-muted-foreground">
        <span className="rounded bg-muted px-1.5 py-0.5 font-mono">{diagram.dialect}</span>
        <span className="inline-flex items-center gap-1">
          {diagram.lastEditor && <span>{diagram.lastEditor} · </span>}
          <span>r{diagram.revision} · {timeAgo(diagram.updatedAt)}</span>
        </span>
      </div>
      <Link
        href={`/diagram/${diagram.id}`}
        className="sr-only"
        aria-label={`Open ${diagram.name}`}
      >
        Open
      </Link>
    </div>
  )
}
