"use client"

import { useEffect } from "react"
import { createCollabMock } from "@/lib/collaboration/mock"
import { usePresence } from "@/stores/presence"
import { useSession } from "@/stores/session"
import { Avatar } from "@/components/shared/avatar"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Wifi, WifiOff } from "lucide-react"

const TEAMMATES = [
  { id: "u_riley", name: "Riley Park" },
  { id: "u_sam", name: "Sam Rivera" },
  { id: "u_morgan", name: "Morgan Chen" },
]

export function PresenceBar() {
  const user = useSession((s) => s.user)
  const { users, status, lastOp, init, setOnline } = usePresence()

  useEffect(() => {
    const mock = createCollabMock([{ id: "__me__", name: user?.name ?? "You" }, ...TEAMMATES])
    return init(mock)
  }, [user, init])

  return (
    <div className="flex items-center gap-2">
      <div className="flex -space-x-1.5">
        {users.map((u) => (
          <div key={u.id} className="relative">
            <Avatar
              name={u.name}
              className="size-6 text-[0.6rem] ring-2 ring-background"
              color={u.color}
            />
            <span
              className={cn(
                "absolute -right-0.5 -bottom-0.5 size-2 rounded-full ring-1 ring-background",
                u.status === "online" && "bg-emerald-500",
                u.status === "away" && "bg-amber-400",
                u.status === "offline" && "bg-muted-foreground"
              )}
            />
          </div>
        ))}
      </div>
      {lastOp && (
        <span className="hidden max-w-40 truncate text-xs text-muted-foreground md:inline">
          {lastOp.actorName} {lastOp.label}
        </span>
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={status === "connected" ? "Online" : "Offline — reconnect"}
        onClick={() => setOnline(status !== "connected")}
      >
        {status === "connected" ? (
          <Wifi className="size-4 text-emerald-500" />
        ) : (
          <WifiOff className="size-4 text-ql-signal" />
        )}
      </Button>
    </div>
  )
}
