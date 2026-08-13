"use client"

import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api/mock"
import { PageHeader } from "@/components/shared/page-header"
import { NewProjectDialog } from "@/components/projects/new-project-dialog"
import { ProjectCard } from "@/components/projects/project-card"
import { DiagramCard } from "@/components/diagrams/diagram-card"
import { EmptyState } from "@/components/shared/empty-state"
import { CardSkeleton } from "@/components/shared/skeleton"
import { Button } from "@/components/ui/button"
import { ArrowRight } from "lucide-react"
import Link from "next/link"

export function Dashboard() {
  const workspaces = useQuery({ queryKey: ["workspaces"], queryFn: () => api.workspaces.list() })
  const projects = useQuery({ queryKey: ["projects"], queryFn: () => api.projects.list() })
  const diagrams = useQuery({ queryKey: ["diagrams"], queryFn: () => api.diagrams.list() })

  const favorites = (projects.data ?? []).filter((p) => p.favorite)
  const recentDiagrams = [...(diagrams.data ?? [])].sort(
    (a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt)
  )

  const loading = workspaces.isLoading || projects.isLoading || diagrams.isLoading

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Overview"
        title="Welcome to the studio"
        description="Here's what's been happening across your schemas."
        actions={<NewProjectDialog />}
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : (
        <>
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Starred projects</h2>
              <Button variant="ghost" size="sm" render={<Link href="/projects" />}>
                All projects <ArrowRight />
              </Button>
            </div>
            {favorites.length === 0 ? (
              <EmptyState
                compact
                mood="idle"
                title="No starred projects yet"
                description="Star a project to pin it here."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {favorites.map((p) => (
                  <ProjectCard key={p.id} project={p} memberNames={[]} />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Recently updated diagrams</h2>
              <span className="text-xs text-muted-foreground">
                {recentDiagrams.length} diagram{recentDiagrams.length === 1 ? "" : "s"}
              </span>
            </div>
            {recentDiagrams.length === 0 ? (
              <EmptyState
                compact
                mood="happy"
                title="No diagrams yet"
                description="Create a project to draw your first schema."
                action={<NewProjectDialog />}
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {recentDiagrams.slice(0, 6).map((d) => (
                  <DiagramCard key={d.id} diagram={d} />
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4">
            <h2 className="font-semibold">Workspaces</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {(workspaces.data ?? []).map((w) => (
                <Link
                  key={w.id}
                  href="/dashboard"
                  className="flex items-center justify-between rounded-xl border border-border bg-card p-4 transition-colors hover:border-ql-accent/40"
                >
                  <div>
                    <h3 className="font-semibold">{w.name}</h3>
                    <p className="text-xs text-muted-foreground">
                      {w.memberCount} members · {w.projectCount} projects
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground">{w.role}</span>
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
