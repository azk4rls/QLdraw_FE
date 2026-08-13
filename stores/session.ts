import { create } from "zustand"
import { api } from "@/lib/api/mock"
import type { UserProfile } from "@/lib/api/types"

const SESSION_KEY = "qldraw-session"

interface SessionState {
  user: UserProfile | null
  loading: boolean
  initialized: boolean
  init: () => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, name?: string) => Promise<void>
  signOut: () => Promise<void>
  updateUser: (patch: Partial<Pick<UserProfile, "name" | "username" | "bio" | "theme">>) => Promise<void>
}

export const useSession = create<SessionState>((set, get) => ({
  user: null,
  loading: true,
  initialized: false,

  init: async () => {
    if (get().initialized) return
    try {
      const cached = localStorage.getItem(SESSION_KEY)
      if (cached) {
        try {
          const user = JSON.parse(cached) as UserProfile
          set({ user, loading: false, initialized: true })
          return
        } catch {
          /* fall through to api */
        }
      }
      const user = await api.auth.me()
      localStorage.setItem(SESSION_KEY, JSON.stringify(user))
      set({ user, loading: false, initialized: true })
    } catch {
      set({ user: null, loading: false, initialized: true })
    }
  },

  signIn: async (email, password) => {
    set({ loading: true })
    try {
      const user = await api.auth.signIn(email, password)
      localStorage.setItem(SESSION_KEY, JSON.stringify(user))
      set({ user, loading: false })
    } catch (err) {
      set({ loading: false })
      throw err
    }
  },

  signUp: async (email, password, name) => {
    set({ loading: true })
    try {
      const user = await api.auth.signUp(email, password, name)
      localStorage.setItem(SESSION_KEY, JSON.stringify(user))
      set({ user, loading: false })
    } catch (err) {
      set({ loading: false })
      throw err
    }
  },

  signOut: async () => {
    await api.auth.signOut()
    localStorage.removeItem(SESSION_KEY)
    set({ user: null })
  },

  updateUser: async (patch) => {
    const updated = await api.users.updateMe(patch)
    localStorage.setItem(SESSION_KEY, JSON.stringify(updated))
    set({ user: updated })
  },
}))
