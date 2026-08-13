"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useMutation } from "@tanstack/react-query"
import { useSession } from "@/stores/session"
import { useTheme } from "@/stores/theme"
import { THEMES } from "@/config/constants"
import { PageHeader } from "@/components/shared/page-header"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Avatar } from "@/components/shared/avatar"
import { toastSuccess, toastError } from "@/stores/ui"
import { Sun, Sparkles, LogOut, CheckCircle2 } from "lucide-react"
import { cn } from "@/lib/utils"

export function Settings() {
  const router = useRouter()
  const user = useSession((s) => s.user)
  const updateUser = useSession((s) => s.updateUser)
  const signOut = useSession((s) => s.signOut)
  const theme = useTheme((s) => s.theme)
  const setTheme = useTheme((s) => s.setTheme)
  const reduceMotion = useTheme((s) => s.reduceMotion)
  const setReduceMotion = useTheme((s) => s.setReduceMotion)

  const [name, setName] = useState(user?.name ?? "")
  const [username, setUsername] = useState(user?.username ?? "")
  const [bio, setBio] = useState(user?.bio ?? "")

  const save = useMutation({
    mutationFn: () => updateUser({ name, username, bio }),
    onSuccess: () => toastSuccess("Profile saved"),
    onError: (e) => toastError("Couldn't save", e.message),
  })

  const syncTheme = useMutation({
    mutationFn: () => updateUser({ theme }),
    onSuccess: () => toastSuccess("Appearance saved"),
  })

  function onChangeTheme(next: typeof theme) {
    setTheme(next)
    syncTheme.mutate()
  }

  async function onSignOut() {
    await signOut()
    router.push("/sign-in")
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <PageHeader
        eyebrow="Settings"
        title="Profile & appearance"
        description="Your identity and how the studio looks."
      />

      <section className="space-y-4 rounded-xl border border-border bg-card p-5">
        <h2 className="flex items-center gap-2 font-semibold">
          <CheckCircle2 className="size-4 text-ql-accent" />
          Profile
        </h2>
        <div className="flex items-center gap-4">
          <Avatar name={user?.name ?? "?"} className="size-12 text-sm" />
          <div className="text-sm">
            <p className="font-medium">{user?.email}</p>
            <p className="text-xs text-muted-foreground">Member since day one.</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="s-name">Name</Label>
            <Input id="s-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-user">Username</Label>
            <Input id="s-user" value={username} onChange={(e) => setUsername(e.target.value)} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="s-bio">Bio</Label>
          <Textarea
            id="s-bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Designs schemas, tells their stories."
          />
        </div>
        <Button onClick={() => save.mutate()} disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save profile"}
        </Button>
      </section>

      <section className="space-y-4 rounded-xl border border-border bg-card p-5">
        <h2 className="flex items-center gap-2 font-semibold">
          <Sun className="size-4 text-ql-accent" />
          Appearance
        </h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {THEMES.map((t) => (
            <button
              key={t.value}
              onClick={() => onChangeTheme(t.value)}
              className={cn(
                "rounded-lg border border-border p-3 text-left transition-colors hover:border-ql-accent/50",
                theme === t.value && "border-ql-accent bg-ql-accent/10 ring-1 ring-ql-accent"
              )}
            >
              <span className="block text-sm font-medium">{t.label}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{t.description}</span>
            </button>
          ))}
        </div>
        <button
          onClick={() => setReduceMotion(!reduceMotion)}
          className="flex w-full items-center justify-between rounded-lg border border-border p-3 text-left hover:border-ql-accent/50"
        >
          <span className="flex items-center gap-2 text-sm">
            <Sparkles className="size-4 text-ql-accent" />
            Reduce motion
          </span>
          <span className={cn("text-xs", reduceMotion ? "text-ql-accent" : "text-muted-foreground")}>
            {reduceMotion ? "On" : "Off"}
          </span>
        </button>
      </section>

      <section className="space-y-3 rounded-xl border border-destructive/40 bg-destructive/5 p-5">
        <h2 className="font-semibold text-destructive">Danger zone</h2>
        <p className="text-sm text-muted-foreground">Sign out of this studio session.</p>
        <Button variant="destructive" onClick={onSignOut}>
          <LogOut />
          Sign out
        </Button>
      </section>
    </div>
  )
}
