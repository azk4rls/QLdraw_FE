export type ConnectionStatus = "connected" | "connecting" | "reconnecting" | "offline"

export interface PresenceUser {
  id: string
  name: string
  avatarUrl?: string
  color: string
  status: "online" | "away" | "offline"
  editing?: string
}

export interface RemoteCursor {
  userId: string
  x: number
  y: number
  color: string
  label: string
}

export interface RemoteSelection {
  userId: string
  color: string
  objectIds: string[]
}

export interface RemoteOp {
  id: string
  actorName: string
  type: string
  label: string
  createdAt: string
}

export interface PresenceClient {
  subscribe(listener: () => void): () => void
  getUsers(): PresenceUser[]
  setStatus(status: PresenceUser["status"]): void
}

export interface CursorClient {
  subscribe(listener: () => void): () => void
  getCursors(): RemoteCursor[]
  sendPosition(x: number, y: number): void
}

export interface CollaborationClient {
  connect(): void
  disconnect(): void
  setOnline(online: boolean): void
  getStatus(): ConnectionStatus
  onStatusChange(listener: (status: ConnectionStatus) => void): () => void
  onRemoteOp(listener: (op: RemoteOp) => void): () => void
}

export interface CollabMock {
  presence: PresenceClient
  cursors: CursorClient
  client: CollaborationClient
  /** Simulate a conflicting remote edit (reconcile demo). */
  simulateConflict(): void
  /** Simulate a colleague editing an object right now. */
  simulateEditing(objectLabel: string): void
}
