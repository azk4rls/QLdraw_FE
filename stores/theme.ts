import { create } from "zustand"
import type { ThemeName } from "@/config/constants"

const STORAGE_KEY = "qldraw-theme"
const REDUCED_KEY = "qldraw-reduced-motion"

export type ThemeSetting = ThemeName

interface ThemeState {
  theme: ThemeSetting
  reduceMotion: boolean
  setTheme: (theme: ThemeSetting) => void
  setReduceMotion: (value: boolean) => void
  init: () => void
}

function systemDark(): boolean {
  if (typeof window === "undefined") return false
  return window.matchMedia("(prefers-color-scheme: dark)").matches
}

export function resolveDark(theme: ThemeSetting): boolean {
  if (theme === "dark") return true
  if (theme === "system") return systemDark()
  if (theme === "ink") return true
  return false
}

export function applyTheme(theme: ThemeSetting) {
  if (typeof document === "undefined") return
  const root = document.documentElement
  const standalone = theme === "paper" || theme === "ink" || theme === "blueprint"
  if (standalone) {
    root.dataset.theme = theme
  } else {
    delete root.dataset.theme
  }
  root.classList.toggle("dark", resolveDark(theme))
}

export const useTheme = create<ThemeState>((set, get) => ({
  theme: "light",
  reduceMotion: false,
  setTheme: (theme) => {
    applyTheme(theme)
    try {
      localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      /* noop */
    }
    set({ theme })
  },
  setReduceMotion: (value) => {
    try {
      localStorage.setItem(REDUCED_KEY, String(value))
    } catch {
      /* noop */
    }
    set({ reduceMotion: value })
  },
  init: () => {
    let theme: ThemeSetting = "light"
    let reduceMotion = false
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored === "light" || stored === "dark" || stored === "system" || stored === "paper" || stored === "ink" || stored === "blueprint") {
        theme = stored
      }
      reduceMotion = localStorage.getItem(REDUCED_KEY) === "true"
    } catch {
      /* noop */
    }
    applyTheme(theme)
    set({ theme, reduceMotion })
  },
}))

export { STORAGE_KEY }
