import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** Editorial panel frame with corner ticks — chapters, story pages, time cards. */
export function PanelFrame({
  children,
  className,
  accent = "var(--ql-ink)",
  ticks = true,
}: {
  children: ReactNode
  className?: string
  accent?: string
  ticks?: boolean
}) {
  return (
    <div
      className={cn("relative rounded-lg border bg-card/60", className)}
      style={{ borderColor: `color-mix(in srgb, ${accent} 55%, transparent)` }}
    >
      {ticks && (
        <svg
          className="pointer-events-none absolute inset-0 size-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden
          style={{ color: accent }}
        >
          <path d="M0 8V0h8M92 0h8v8M100 92v8h-8M8 100H0v-8" fill="none" stroke="currentColor" strokeWidth="2.5" />
        </svg>
      )}
      {children}
    </div>
  )
}
