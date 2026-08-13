import { create } from "zustand"
import type {
  CollabMock,
  ConnectionStatus,
  PresenceUser,
  RemoteCursor,
  RemoteOp,
} from "@/lib/collaboration/types"

interface PresenceState {
  status: ConnectionStatus
  users: PresenceUser[]
  cursors: RemoteCursor[]
  lastOp: RemoteOp | null
  conflictCount: number
  mock: CollabMock | null
  init: (mock: CollabMock) => () => void
  setOnline: (online: boolean) => void
  simulateConflict: () => void
  simulateEditing: (label: string) => void
}

export const usePresence = create<PresenceState>((set, get) => ({
  status: "connecting",
  users: [],
  cursors: [],
  lastOp: null,
  conflictCount: 0,
  mock: null,
  init: (mock) => {
    set({
      mock,
      users: mock.presence.getUsers(),
      status: mock.client.getStatus(),
    })
    const offs = [
      mock.presence.subscribe(() => set({ users: mock.presence.getUsers() })),
      mock.cursors.subscribe(() => set({ cursors: mock.cursors.getCursors() })),
      mock.client.onStatusChange((status) => set({ status })),
      mock.client.onRemoteOp((op) => set({ lastOp: op })),
    ]
    mock.client.connect()
    return () => {
      offs.forEach((off) => off())
      mock.client.disconnect()
    }
  },
  setOnline: (online) => {
    get().mock?.client.setOnline(online)
  },
  simulateConflict: () => {
    get().mock?.simulateConflict()
    set((s) => ({ conflictCount: s.conflictCount + 1 }))
  },
  simulateEditing: (label) => {
    get().mock?.simulateEditing(label)
  },
}))
