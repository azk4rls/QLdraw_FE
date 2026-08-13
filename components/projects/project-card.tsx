"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api/mock"
import type { ProjectSummary } from "@/lib/api/types"
import { AvatarStack } from "@/components/shared/avatar"
import { Button } from "@/components/ui/button"
import { Star, PenTool } from "lucide-react"
import { cn } from "@/lib/utils"

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return "just now"
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(iso).toLocaleDateString()
}

export function ProjectCard({
  project,
  memberNames,
}: {
  project: ProjectSummary
  memberNames?: string[]
}) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const fav = useMutation({
    mutationFn: () => api.favorites.toggle("project", project.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
    },
  })

  return (
    <div
      className="group flex cursor-pointer flex-col gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-ql-accent/40"
      onClick={() => router.push(`/projects/${project.id}`)}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-muted p-1.5">
            <PenTool className="size-4 text-ql-accent" />
          </span>
          <div className="min-w-0">
            <h3 className="truncate font-semibold">{project.name}</h3>
            <p className="text-xs text-muted-foreground">{project.workspaceName}</p>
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
          <Star className={cn("size-4", project.favorite && "fill-amber-400 text-amber-400")} />
        </Button>
      </div>
      {project.description && (
        <p className="line-clamp-2 text-sm text-muted-foreground">{project.description}</p>
      )}
      <div className="mt-auto flex items-center justify-between gap-2 pt-1">
        <AvatarStack names={memberNames ?? []} />
        <div className="text-right text-xs text-muted-foreground">
          <p>{project.memberCount} member{project.memberCount === 1 ? "" : "s"}</p>
          <p>Updated {timeAgo(project.updatedAt)}</p>
        </div>
      </div>
      <Link
        href={`/projects/${project.id}`}
        className="sr-only"
        aria-label={`Open ${project.name}`}
      >
        Open
      </Link>
    </div>
  )
}
