"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api/mock"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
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
import { toastSuccess } from "@/stores/ui"
import { Plus } from "lucide-react"

export function NewProjectDialog({
  workspaceId = "ws_personal",
  triggerClassName,
}: {
  workspaceId?: string
  triggerClassName?: string
}) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [templateSlug, setTemplateSlug] = useState("e-commerce")

  const templates = useQuery({
    queryKey: ["templates"],
    queryFn: () => api.templates.list(),
  })

  const create = useMutation({
    mutationFn: () =>
      api.projects.create({
        workspaceId,
        name: name.trim() || "Untitled project",
        description: description.trim() || undefined,
        templateSlug,
        diagramName: `${name.trim() || "Untitled"} diagram`,
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["projects"] })
      queryClient.invalidateQueries({ queryKey: ["dashboard"] })
      setOpen(false)
      toastSuccess("Case opened", "Project created.", true)
      if (res.diagram) {
        router.push(`/diagram/${res.diagram.id}`)
      } else {
        router.push(`/projects/${res.project.id}`)
      }
    },
  })

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button className={triggerClassName} variant="outline" />}
      >
        <Plus />
        New project
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Open a new case</DialogTitle>
          <DialogDescription>
            Start from a template or a blank canvas. You can switch dialects later.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            create.mutate()
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="p-name">Project name</Label>
            <Input
              id="p-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Acme"
              autoFocus
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p-desc">Description</Label>
            <Textarea
              id="p-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this schema about?"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Starter schema</Label>
            <Select value={templateSlug} onValueChange={(v) => setTemplateSlug(v ?? "")}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {templates.data?.map((t) => (
                  <SelectItem key={t.slug} value={t.slug}>
                    <span className="font-medium">{t.name}</span>
                    <span className="text-xs text-muted-foreground">
                      · {t.tableCount} tables
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? "Creating…" : "Create project"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
