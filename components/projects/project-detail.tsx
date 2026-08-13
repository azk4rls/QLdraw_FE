"use client"

import { useRouter } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api/mock"
import { PageHeader } from "@/components/shared/page-header"
import { DiagramCard } from "@/components/diagrams/diagram-card"
import { EmptyState } from "@/components/shared/empty-state"
import { ErrorState } from "@/components/shared/empty-state"
import { CardSkeleton } from "@/components/shared/skeleton"
import { Avatar } from "@/components/shared/avatar"
import { Button } from "@/components/ui/button"
import { NewDiagramDialog } from "@/components/diagrams/new-diagram-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { toastSuccess, toastError } from "@/stores/ui"
import { ArrowLeft, Star, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import Link from "next/link"

export function ProjectDetail({ projectId }: { projectId: string }) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const project = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => api.projects.get(projectId),
  })
  const fav = useMutation({
    mutationFn: () => api.favorites.toggle("project", projectId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["project", projectId] })
      queryClient.invalidateQueries({ queryKey: ["projects"] })
    },
  })
  const remove = useMutation({
    mutationFn: () => api.projects.remove(projectId),
    onSuccess: () => {
      toastSuccess("Project deleted")
      router.push("/projects")
    },
    onError: (e) => toastError("Couldn't delete project", e.message),
  })

  if (project.isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    )
  }

  if (project.isError || !project.data) {
    return (
      <ErrorState
        title="Project not found"
        cause={project.error?.message}
        onBack={() => router.push("/projects")}
      />
    )
  }

  const p = project.data

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" render={<Link href="/projects" />}>
        <ArrowLeft />
        Projects
      </Button>
      <PageHeader
        eyebrow={p.workspaceName}
        title={p.name}
        description={p.description}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              aria-label="Star"
              onClick={() => fav.mutate()}
            >
              <Star className={cn("size-4", p.favorite && "fill-amber-400 text-amber-400")} />
            </Button>
            <Dialog>
              <DialogTrigger render={<Button variant="outline" size="icon" />} aria-label="Delete">
                <Trash2 className="size-4 text-destructive" />
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Delete “{p.name}”?</DialogTitle>
                  <DialogDescription>
                    This removes the project and every diagram inside it. This can&apos;t be undone.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="destructive" onClick={() => remove.mutate()} disabled={remove.isPending}>
                    {remove.isPending ? "Deleting…" : "Delete project"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <NewDiagramDialog projectId={p.id} />
          </div>
        }
      />

      <section className="space-y-3">
        <h2 className="font-semibold">Diagrams</h2>
        {p.diagrams.length === 0 ? (
          <EmptyState
            mood="happy"
            title="No diagrams yet"
            description="Draw your first schema in this project."
            action={<NewDiagramDialog projectId={p.id} />}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {p.diagrams.map((d) => (
              <DiagramCard key={d.id} diagram={d} showProject={false} />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Members ({p.members.length})</h2>
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {p.members.map((m) => (
            <li key={m.userId} className="flex items-center gap-3 px-4 py-2.5">
              <Avatar name={m.name} src={m.avatarUrl} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{m.name}</p>
                <p className="truncate text-xs text-muted-foreground">{m.email}</p>
              </div>
              <span className="rounded bg-muted px-2 py-0.5 text-xs capitalize">{m.role}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
