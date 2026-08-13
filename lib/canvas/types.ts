import type { ID } from "@/lib/schema/types"

export interface CanvasState {
  tablePositions: Record<ID, { x: number; y: number }>
  tableSizes: Record<ID, { width: number; height: number }>
  notePositions: Record<ID, { x: number; y: number }>
  viewport?: { x: number; y: number; zoom: number }
  collapsed: ID[]
  hidden: ID[]
}

export function emptyCanvasState(): CanvasState {
  return {
    tablePositions: {},
    tableSizes: {},
    notePositions: {},
    collapsed: [],
    hidden: [],
  }
}
