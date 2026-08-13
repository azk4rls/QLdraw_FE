import { create } from "zustand"
import type { DatabaseSchema } from "@/lib/schema/types"
import type { CanvasState } from "@/lib/canvas/types"
import type { SchemaCommand } from "@/lib/schema/commands"
import type { DiagramDetail, DiagramPermissions } from "@/lib/api/types"
import type { SaveState } from "@/config/constants"
import { useUi } from "@/stores/ui"

const HISTORY_LIMIT = 100

interface DiagramState {
  id: string
  name: string
  description?: string
  dialect: string
  schema: DatabaseSchema
  canvas: CanvasState
  revision: number
  permissions: DiagramPermissions
  saveState: SaveState
  loaded: boolean
  undoStack: SchemaCommand[]
  redoStack: SchemaCommand[]
  lastSavedAt: string | null
  load: (detail: DiagramDetail) => void
  execute: (cmd: SchemaCommand) => void
  executeAndToast: (cmd: SchemaCommand, toastTitle?: string) => void
  undo: () => void
  redo: () => void
  setSaveState: (state: SaveState) => void
  setOffline: (offline: boolean) => void
  reset: () => void
}

let saveTimer: ReturnType<typeof setTimeout> | null = null

export const useDiagram = create<DiagramState>((set, get) => ({
  id: "",
  name: "",
  dialect: "postgresql",
  schema: {
    version: 1,
    tables: [],
    relations: [],
    chapters: [],
    notes: [],
    metadata: { createdAt: "", updatedAt: "" },
  },
  canvas: { tablePositions: {}, tableSizes: {}, notePositions: {}, collapsed: [], hidden: [] },
  revision: 0,
  permissions: { canEdit: true, canComment: true, role: "editor" },
  saveState: "saved",
  loaded: false,
  undoStack: [],
  redoStack: [],
  lastSavedAt: null,

  load: (detail) => {
    if (saveTimer) clearTimeout(saveTimer)
    set({
      id: detail.id,
      name: detail.name,
      description: detail.description,
      dialect: detail.dialect,
      schema: detail.schema,
      canvas: detail.layout ?? { tablePositions: {}, tableSizes: {}, notePositions: {}, collapsed: [], hidden: [] },
      revision: detail.revision,
      permissions: detail.permissions,
      saveState: "saved",
      loaded: true,
      undoStack: [],
      redoStack: [],
      lastSavedAt: detail.updatedAt,
    })
  },

  execute: (cmd) => {
    const state = get()
    if (!state.permissions.canEdit) return
    const schemaAfter = cmd.apply(state.schema)
    const canvasAfter = cmd.canvasApply ? cmd.canvasApply(state.canvas) : state.canvas
    const undoStack = [...state.undoStack, cmd].slice(-HISTORY_LIMIT)
    set({
      schema: schemaAfter,
      canvas: canvasAfter,
      undoStack,
      redoStack: [],
      saveState: state.saveState === "offline" || state.saveState === "reconnecting" ? "unsaved" : "saving",
    })
    scheduleSave()
  },

  executeAndToast: (cmd, toastTitle) => {
    get().execute(cmd)
    useUi.getState().toast({
      title: toastTitle ?? cmd.label,
      type: "success",
    })
  },

  undo: () => {
    const state = get()
    const cmd = state.undoStack[state.undoStack.length - 1]
    if (!cmd) return
    const schema = cmd.undo(state.schema)
    const canvas = cmd.canvasUndo ? cmd.canvasUndo(state.canvas) : state.canvas
    set({
      schema,
      canvas,
      undoStack: state.undoStack.slice(0, -1),
      redoStack: [...state.redoStack, cmd],
      saveState: state.saveState === "offline" || state.saveState === "reconnecting" ? "unsaved" : "saving",
    })
    scheduleSave()
  },

  redo: () => {
    const state = get()
    const cmd = state.redoStack[state.redoStack.length - 1]
    if (!cmd) return
    const schema = cmd.apply(state.schema)
    const canvas = cmd.canvasApply ? cmd.canvasApply(state.canvas) : state.canvas
    set({
      schema,
      canvas,
      undoStack: [...state.undoStack, cmd].slice(-HISTORY_LIMIT),
      redoStack: state.redoStack.slice(0, -1),
      saveState: state.saveState === "offline" || state.saveState === "reconnecting" ? "unsaved" : "saving",
    })
    scheduleSave()
  },

  setSaveState: (saveState) => set({ saveState }),

  setOffline: (offline) => {
    const saveState = offline ? "offline" : "reconnecting"
    set({ saveState })
    if (offline) {
      if (saveTimer) clearTimeout(saveTimer)
    } else {
      setTimeout(() => {
        const s = get()
        if (s.saveState === "reconnecting") {
          set({ saveState: "saved", lastSavedAt: new Date().toISOString() })
          useUi.getState().toast({ title: "Back online", description: "Changes are saved.", type: "success" })
        }
      }, 1800)
    }
  },

  reset: () => {
    if (saveTimer) clearTimeout(saveTimer)
    set({
      loaded: false,
      saveState: "saved",
      undoStack: [],
      redoStack: [],
    })
  },
}))

function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    const state = useDiagram.getState()
    if (state.saveState === "offline" || state.saveState === "reconnecting") return
    useDiagram.setState({
      saveState: "saved",
      revision: state.revision + 1,
      lastSavedAt: new Date().toISOString(),
    })
  }, 900)
}

export function selectCanUndo(s: DiagramState): boolean {
  return s.undoStack.length > 0
}
export function selectCanRedo(s: DiagramState): boolean {
  return s.redoStack.length > 0
}
