"use client"

import { useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { api } from "@/lib/api/mock"
import { PageHeader } from "@/components/shared/page-header"
import { NewProjectDialog } from "@/components/projects/new-project-dialog"
import { ProjectCard } from "@/components/projects/project-card"
import { EmptyState } from "@/components/shared/empty-state"
import { CardSkeleton } from "@/components/shared/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Search } from "lucide-react"

type Filter = "all" | "favorites" | "shared"

export default function ProjectsPage() {
  const [filter, setFilter] = useState<Filter>("all")
  const [q, setQ] = useState("")
  const projects = useQuery({
    queryKey: ["projects"],
    queryFn: () => api.projects.list(),
  })

  const shown = useMemo(() => {
    let items = projects.data ?? []
    if (filter === "favorites") items = items.filter((p) => p.favorite)
    if (filter === "shared") items = items.filter((p) => p.role !== "owner")
    if (q.trim()) {
      const needle = q.trim().toLowerCase()
      items = items.filter(
        (p) => p.name.toLowerCase().includes(needle) || p.description?.toLowerCase().includes(needle)
      )
    }
    return items
  }, [projects.data, filter, q])

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Projects"
        title="All projects"
        description="Every case you're working on, across workspaces."
        actions={<NewProjectDialog />}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="favorites">Starred</TabsTrigger>
            <TabsTrigger value="shared">Shared</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter projects…"
            className="pl-8"
          />
        </div>
      </div>

      {projects.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : shown.length === 0 ? (
        <EmptyState
          mood="idle"
          title="No projects here"
          description={q ? "Try a different search." : "Create a project to start drawing."}
          action={q ? undefined : <NewProjectDialog />}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => (
            <ProjectCard key={p.id} project={p} memberNames={[]} />
          ))}
        </div>
      )}
    </div>
  )
}
