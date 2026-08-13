"use client"

import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api } from "@/lib/api/mock"
import { PageHeader } from "@/components/shared/page-header"
import { Avatar } from "@/components/shared/avatar"
import { EmptyState } from "@/components/shared/empty-state"
import { ListRowSkeleton } from "@/components/shared/skeleton"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { toastSuccess, toastError } from "@/stores/ui"
import { MoreHorizontal, MailPlus } from "lucide-react"

const ROLES = ["owner", "admin", "editor", "commenter", "viewer"] as const

export function Team() {
  const queryClient = useQueryClient()
  const workspaces = useQuery({ queryKey: ["workspaces"], queryFn: () => api.workspaces.list() })
  const [wsId] = useState<string>("")
  const workspaceId = wsId || workspaces.data?.[0]?.id || ""
  const members = useQuery({
    queryKey: ["members", workspaceId],
    queryFn: () => api.workspaces.members(workspaceId),
    enabled: !!workspaceId,
  })

  const [email, setEmail] = useState("")
  const [role, setRole] = useState<(typeof ROLES)[number]>("editor")

  const invite = useMutation({
    mutationFn: () => api.workspaces.invite(workspaceId, email, role),
    onSuccess: () => {
      toastSuccess("Invitation sent", email)
      setEmail("")
      queryClient.invalidateQueries({ queryKey: ["members", workspaceId] })
    },
    onError: (e) => toastError("Invite failed", e.message),
  })

  const removeMember = useMutation({
    mutationFn: (userId: string) => api.workspaces.removeMember(workspaceId, userId),
    onSuccess: () => {
      toastSuccess("Member removed")
      queryClient.invalidateQueries({ queryKey: ["members", workspaceId] })
    },
  })

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Team"
        title="Members & invites"
        description="Manage who can open the case files."
      />
      <form
        className="flex flex-wrap items-end gap-2 rounded-xl border border-border bg-card p-4"
        onSubmit={(e) => {
          e.preventDefault()
          invite.mutate()
        }}
      >
        <div className="min-w-40 flex-1 space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Email</label>
          <Input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="teammate@studio.dev"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Role</label>
          <Select value={role} onValueChange={(v) => setRole(v as typeof role)}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ROLES.map((r) => (
                <SelectItem key={r} value={r} className="capitalize">
                  {r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" disabled={invite.isPending}>
          <MailPlus />
          {invite.isPending ? "Sending…" : "Invite"}
        </Button>
      </form>

      {members.isLoading ? (
        <div className="space-y-2">
          <ListRowSkeleton />
          <ListRowSkeleton />
          <ListRowSkeleton />
        </div>
      ) : !members.data?.length ? (
        <EmptyState compact mood="idle" title="No members yet" description="Invite someone to join this workspace." />
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {members.data.map((m) => (
            <li key={m.userId} className="flex items-center gap-3 px-4 py-2.5">
              <Avatar name={m.name} src={m.avatarUrl} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{m.name}</p>
                <p className="truncate text-xs text-muted-foreground">{m.email}</p>
              </div>
              <span className="rounded bg-muted px-2 py-0.5 text-xs capitalize">{m.role}</span>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={<Button variant="ghost" size="icon-sm" />}
                  aria-label={`Options for ${m.name}`}
                >
                  <MoreHorizontal />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={m.role === "owner"}
                    onClick={() => removeMember.mutate(m.userId)}
                  >
                    Remove member
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
