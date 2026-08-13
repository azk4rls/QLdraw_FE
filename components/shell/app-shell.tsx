"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "@/stores/session"
import { useTheme } from "@/stores/theme"
import { Header } from "@/components/shell/header"
import { Sidebar } from "@/components/shell/sidebar"
import { AppCommandRing } from "@/components/shell/app-command-ring"
import { CardSkeleton } from "@/components/shared/skeleton"

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const user = useSession((s) => s.user)
  const loading = useSession((s) => s.loading)
  const initialized = useSession((s) => s.initialized)
  const themeInit = useTheme((s) => s.init)

  useEffect(() => {
    themeInit()
  }, [themeInit])

  useEffect(() => {
    if (initialized && !user && !loading) {
      router.replace("/sign-in")
    }
  }, [initialized, user, loading, router])

  if (!initialized || loading) {
    return (
      <div className="flex min-h-svh items-center justify-center">
        <div className="w-full max-w-md space-y-3 p-6">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="ql-grid flex min-h-svh items-center justify-center">
        <p className="text-sm text-muted-foreground">Checking your credentials…</p>
      </div>
    )
  }

  return (
    <div className="flex min-h-svh flex-col">
      <Header />
      <div className="flex flex-1">
        <Sidebar />
        <main className="flex min-w-0 flex-1 flex-col bg-background">
          <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">{children}</div>
        </main>
      </div>
      <AppCommandRing />
    </div>
  )
}
