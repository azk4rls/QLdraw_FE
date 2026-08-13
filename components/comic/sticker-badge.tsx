import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export function StickerBadge({
  children,
  className,
  tone = "neutral",
  rotation = -3,
}: {
  children: ReactNode
  className?: string
  tone?: "neutral" | "signal" | "accent"
  rotation?: number
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[0.7rem] font-bold tracking-wide uppercase",
        tone === "neutral" && "border-border bg-card text-muted-foreground",
        tone === "signal" && "border-ql-signal bg-ql-signal/10 text-ql-signal",
        tone === "accent" && "border-ql-accent bg-ql-accent/10 text-ql-accent",
        className
      )}
      style={{ transform: `rotate(${rotation}deg)` }}
    >
      {children}
    </span>
  )
}
