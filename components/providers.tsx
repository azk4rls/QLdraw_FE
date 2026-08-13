"use client"

import { useEffect } from "react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { useTheme } from "@/stores/theme"
import { useSession } from "@/stores/session"
import { Toaster } from "@/components/shared/toaster"

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

export function AppProviders({ children }: { children: React.ReactNode }) {
  const themeInit = useTheme((s) => s.init)
  const sessionInit = useSession((s) => s.init)

  useEffect(() => {
    themeInit()
    sessionInit()
  }, [themeInit, sessionInit])

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster />
    </QueryClientProvider>
  )
}
