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
import { Plus, Table2 } from "lucide-react"

export function NewDiagramDialog({
  projectId,
  triggerClassName,
}: {
  projectId: string
  triggerClassName?: string
}) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [templateSlug, setTemplateSlug] = useState("")

  const templates = useQuery({
    queryKey: ["templates"],
    queryFn: () => api.templates.list(),
  })

  const create = useMutation({
    mutationFn: () =>
      api.diagrams.create({
        projectId,
        name: name.trim() || "Untitled diagram",
        description: description.trim() || undefined,
        templateSlug: templateSlug || undefined,
      }),
    onSuccess: (detail) => {
      queryClient.invalidateQueries({ queryKey: ["project", projectId] })
      queryClient.invalidateQueries({ queryKey: ["diagrams"] })
      setOpen(false)
      toastSuccess("Diagram created", "Ready to draw.", true)
      router.push(`/diagram/${detail.id}`)
    },
  })

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button className={triggerClassName} variant="default" />}>
        <Plus />
        New diagram
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="inline-flex items-center gap-2">
            <Table2 className="size-4 text-ql-accent" />
            New diagram
          </DialogTitle>
          <DialogDescription>Blank canvas or a starter schema.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            create.mutate()
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="d-name">Diagram name</Label>
            <Input
              id="d-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Storefront"
              autoFocus
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="d-desc">Description</Label>
            <Textarea
              id="d-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What's the story here?"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Starter schema</Label>
            <Select value={templateSlug} onValueChange={(v) => setTemplateSlug(v ?? "")}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Blank schema</SelectItem>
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
              {create.isPending ? "Creating…" : "Create diagram"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
