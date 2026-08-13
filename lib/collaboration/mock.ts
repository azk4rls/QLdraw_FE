import type {
  CollabMock,
  CollaborationClient,
  ConnectionStatus,
  CursorClient,
  PresenceClient,
  PresenceUser,
  RemoteCursor,
  RemoteOp,
} from "@/lib/collaboration/types"
import { PRESENCE_COLORS } from "@/config/constants"

function makeListenerSet<T>() {
  const listeners = new Set<(value: T) => void>()
  return {
    add: (l: (value: T) => void) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    emit: (v: T) => listeners.forEach((l) => l(v)),
  }
}

export function createCollabMock(
  teammates: { id: string; name: string; color?: string }[],
  opts?: { onConflict?: () => void }
): CollabMock {
  const users: PresenceUser[] = teammates.map((t, i) => ({
    id: t.id,
    name: t.name,
    color: t.color ?? PRESENCE_COLORS[i % PRESENCE_COLORS.length],
    status: "online",
  }))

  const presenceEvents = makeListenerSet<void>()
  const cursorEvents = makeListenerSet<void>()
  const statusEvents = makeListenerSet<ConnectionStatus>()
  const opEvents = makeListenerSet<RemoteOp>()

  let status: ConnectionStatus = "connected"
  let online = true
  let statusTimer: ReturnType<typeof setTimeout> | null = null

  const presenceClient: PresenceClient = {
    subscribe: presenceEvents.add,
    getUsers: () => users,
    setStatus: (s) => {
      const self = users.find((u) => u.id === "__me__")
      if (self) {
        self.status = s
        presenceEvents.emit()
      }
    },
  }

  // Simulate remote cursors drifting around the canvas.
  const cursors = new Map<string, RemoteCursor>()
  for (const u of users) {
    cursors.set(u.id, {
      userId: u.id,
      x: 200 + Math.random() * 400,
      y: 100 + Math.random() * 300,
      color: u.color,
      label: u.name.split(" ")[0],
    })
  }

  let cursorTimer: ReturnType<typeof setInterval> | null = null
  function startCursorSim() {
    if (cursorTimer) return
    cursorTimer = setInterval(() => {
      for (const c of cursors.values()) {
        c.x += (Math.random() - 0.5) * 60
        c.y += (Math.random() - 0.5) * 40
        c.x = Math.max(0, Math.min(1200, c.x))
        c.y = Math.max(0, Math.min(700, c.y))
      }
      cursorEvents.emit()
    }, 180)
  }
  function stopCursorSim() {
    if (cursorTimer) {
      clearInterval(cursorTimer)
      cursorTimer = null
    }
  }
  startCursorSim()

  let opTimer: ReturnType<typeof setInterval> | null = null
  const opPool: [string, string][] = [
    ["Riley Park", "is checking the users table"],
    ["Sam Rivera", "added a column to orders"],
    ["Riley Park", "moved payments"],
    ["Morgan Chen", "viewed revisions"],
    ["Sam Rivera", "wrote a note"],
  ]
  function startOpSim() {
    if (opTimer) return
    opTimer = setInterval(() => {
      if (!online) return
      const [actor, label] = opPool[Math.floor(Math.random() * opPool.length)]
      opEvents.emit({
        id: `op_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        actorName: actor,
        type: "remote",
        label,
        createdAt: new Date().toISOString(),
      })
    }, 9000)
  }
  startOpSim()

  function setStatus(next: ConnectionStatus) {
    status = next
    statusEvents.emit(next)
  }

  const collaborationClient: CollaborationClient = {
    connect: () => {
      if (!online) return
      setStatus("connected")
      startCursorSim()
      startOpSim()
    },
    disconnect: () => {
      setStatus("offline")
      stopCursorSim()
      if (opTimer) clearInterval(opTimer)
      opTimer = null
    },
    setOnline: (next) => {
      online = next
      if (next) {
        setStatus("reconnecting")
        if (statusTimer) clearTimeout(statusTimer)
        statusTimer = setTimeout(() => setStatus("connected"), 1600)
        startCursorSim()
        startOpSim()
      } else {
        setStatus("offline")
        stopCursorSim()
        if (opTimer) clearInterval(opTimer)
        opTimer = null
      }
    },
    getStatus: () => status,
    onStatusChange: statusEvents.add,
    onRemoteOp: opEvents.add,
  }

  return {
    presence: presenceClient,
    cursors: {
      subscribe: cursorEvents.add,
      getCursors: () => [...cursors.values()],
      sendPosition: () => {},
    },
    client: collaborationClient,
    simulateConflict: () => {
      opts?.onConflict?.()
      opEvents.emit({
        id: `op_conflict_${Date.now().toString(36)}`,
        actorName: "Riley Park",
        type: "conflict",
        label: "edited orders at the same time — QLdraw reconciled",
        createdAt: new Date().toISOString(),
      })
    },
    simulateEditing: (label: string) => {
      const u = users[Math.floor(Math.random() * users.length)]
      u.editing = label
      presenceEvents.emit()
      setTimeout(() => {
        u.editing = undefined
        presenceEvents.emit()
      }, 4000)
    },
  }
}
