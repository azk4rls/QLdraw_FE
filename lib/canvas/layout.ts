import type { DatabaseSchema } from "@/lib/schema/types"
import type { CanvasState } from "@/lib/canvas/types"

export const TABLE_WIDTH = 260
export const TABLE_ROW_HEIGHT = 28
export const TABLE_HEADER_HEIGHT = 44
export const H_GAP = 80
export const V_GAP = 60

/**
 * Layered auto-layout: place tables in columns by longest path from root
 * (sources = tables that nothing references). Keeps chapter containment
 * approximately by sorting stable. Pure — reversible via undo.
 */
export function autoLayout(schema: DatabaseSchema): CanvasState {
  const next: CanvasState = {
    tablePositions: {},
    tableSizes: {},
    notePositions: {},
    collapsed: [],
    hidden: [],
  }

  const layerOf = new Map<string, number>()
  const childrenOf = new Map<string, string[]>()
  const parentsOf = new Map<string, string[]>()

  for (const t of schema.tables) {
    layerOf.set(t.id, 0)
    childrenOf.set(t.id, [])
    parentsOf.set(t.id, [])
  }
  for (const r of schema.relations) {
    const parent = r.fromTableId
    const child = r.toTableId
    if (!childrenOf.has(parent) || !parentsOf.has(child)) continue
    childrenOf.get(parent)!.push(child)
    parentsOf.get(child)!.push(parent)
  }

  // Longest-path layering from sources.
  const visited = new Set<string>()
  function walk(id: string) {
    if (visited.has(id)) return
    visited.add(id)
    for (const parent of parentsOf.get(id) ?? []) {
      walk(parent)
      const candidate = (layerOf.get(parent) ?? 0) + 1
      layerOf.set(id, Math.max(layerOf.get(id) ?? 0, candidate))
    }
  }
  for (const t of schema.tables) walk(t.id)

  const order = [...schema.tables]
    .sort((a, b) => (layerOf.get(a.id) ?? 0) - (layerOf.get(b.id) ?? 0))
    .sort((a, b) => {
      const chapterA = schema.chapters.find((c) => c.memberIds.includes(a.id))
      const chapterB = schema.chapters.find((c) => c.memberIds.includes(b.id))
      const ca = chapterA?.order ?? -1
      const cb = chapterB?.order ?? -1
      return ca - cb
    })

  const rowsPerLayer = new Map<number, number>()
  for (const t of order) {
    const layer = layerOf.get(t.id) ?? 0
    rowsPerLayer.set(layer, (rowsPerLayer.get(layer) ?? 0) + 1)
  }

  const colHeights = new Map<number, number>()
  for (const t of order) {
    const layer = layerOf.get(t.id) ?? 0
    const col = colHeights.get(layer) ?? 0
    const x = layer * (TABLE_WIDTH + H_GAP)
    const y = col * (TABLE_HEADER_HEIGHT + TABLE_ROW_HEIGHT * 4 + V_GAP)
    next.tablePositions[t.id] = { x: x + 40, y: y + 40 }
    colHeights.set(layer, col + 1)
  }

  for (const n of schema.notes) {
    next.notePositions[n.id] = {
      x: (n.position.x || 0) + 60,
      y: (n.position.y || 0) + 40,
    }
  }

  return next
}
