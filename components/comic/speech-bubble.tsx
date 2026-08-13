import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

type TailSide = "bottom" | "left" | "top" | "right"

const tailClasses: Record<TailSide, string> = {
  bottom: "left-8 -bottom-2.5",
  left: "top-8 -left-2.5 rotate-[-90deg]",
  top: "left-8 -top-2.5 rotate-180",
  right: "top-8 -right-2.5 rotate-90",
}

export function SpeechBubble({
  children,
  className,
  tail = "bottom",
  accent = "var(--ql-ink)",
}: {
  children: ReactNode
  className?: string
  tail?: TailSide
  accent?: string
}) {
  return (
    <div
      className={cn(
        "relative rounded-xl border-1.5 bg-card px-3.5 py-2.5 text-sm text-card-foreground shadow-sm",
        className
      )}
      style={{ borderColor: accent }}
    >
      <svg
        viewBox="0 0 12 12"
        className={cn("absolute size-3", tailClasses[tail])}
        aria-hidden
        style={{ color: accent }}
      >
        <path
          d="M0 12L12 0v12H0z"
          fill="transparent"
          stroke="currentColor"
          strokeWidth="2"
        />
      </svg>
      {children}
    </div>
  )
}
