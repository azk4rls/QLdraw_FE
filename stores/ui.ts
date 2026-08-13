import { create } from "zustand"

export type ToastType = "success" | "info" | "warning" | "error"

export interface Toast {
  id: string
  title: string
  description?: string
  type: ToastType
  duration?: number
  comic?: boolean
}

interface UiState {
  toasts: Toast[]
  toast: (toast: Omit<Toast, "id">) => void
  dismiss: (id: string) => void
  commandRingOpen: boolean
  setCommandRingOpen: (open: boolean) => void
}

let toastCounter = 0

export const useUi = create<UiState>((set) => ({
  toasts: [],
  toast: (input) => {
    const id = `toast_${Date.now().toString(36)}_${++toastCounter}`
    const toast: Toast = { ...input, id }
    set((s) => ({ toasts: [...s.toasts, toast] }))
    const duration = input.type === "error" ? 0 : input.type === "warning" ? 6000 : input.duration ?? 3500
    if (duration > 0) {
      setTimeout(() => {
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
      }, duration)
    }
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  commandRingOpen: false,
  setCommandRingOpen: (open) => set({ commandRingOpen: open }),
}))

export function toastSuccess(title: string, description?: string, comic?: boolean) {
  useUi.getState().toast({ title, description, type: "success", comic })
}
export function toastInfo(title: string, description?: string) {
  useUi.getState().toast({ title, description, type: "info" })
}
export function toastWarning(title: string, description?: string) {
  useUi.getState().toast({ title, description, type: "warning" })
}
export function toastError(title: string, description?: string) {
  useUi.getState().toast({ title, description, type: "error" })
}
