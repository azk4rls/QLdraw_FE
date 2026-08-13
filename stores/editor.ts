import { create } from "zustand"
import type { ToolMode } from "@/config/constants"

export type EditorSurface =
  | "none"
  | "table"
  | "column"
  | "relation"
  | "note"
  | "comment"
  | "chapter"

interface EditorState {
  tool: ToolMode
  setTool: (tool: ToolMode) => void
  selection: string[]
  setSelection: (ids: string[]) => void
  surface: EditorSurface
  surfaceTargetId: string | null
  openSurface: (surface: EditorSurface, targetId?: string | null) => void
  closeSurface: () => void
  grid: boolean
  toggleGrid: () => void
  minimap: boolean
  toggleMinimap: () => void
  inspector: boolean
  toggleInspector: () => void
  fullscreen: boolean
  toggleFullscreen: () => void
  searchOpen: boolean
  setSearchOpen: (open: boolean) => void
  cheatsheetOpen: boolean
  setCheatsheetOpen: (open: boolean) => void
  focusRequest: { tableId: string } | null
  focusObject: (tableId: string) => void
  clearFocus: () => void
}

export const useEditor = create<EditorState>((set) => ({
  tool: "select",
  setTool: (tool) => set({ tool, selection: [] }),
  selection: [],
  setSelection: (selection) => set({ selection }),
  surface: "none",
  surfaceTargetId: null,
  openSurface: (surface, targetId = null) => set({ surface, surfaceTargetId: targetId }),
  closeSurface: () => set({ surface: "none", surfaceTargetId: null }),
  grid: true,
  toggleGrid: () => set((s) => ({ grid: !s.grid })),
  minimap: true,
  toggleMinimap: () => set((s) => ({ minimap: !s.minimap })),
  inspector: false,
  toggleInspector: () => set((s) => ({ inspector: !s.inspector })),
  fullscreen: false,
  toggleFullscreen: () => set((s) => ({ fullscreen: !s.fullscreen })),
  searchOpen: false,
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  cheatsheetOpen: false,
  setCheatsheetOpen: (cheatsheetOpen) => set({ cheatsheetOpen }),
  focusRequest: null,
  focusObject: (tableId) => set({ focusRequest: { tableId } }),
  clearFocus: () => set({ focusRequest: null }),
}))
