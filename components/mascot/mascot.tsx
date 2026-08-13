import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export type MascotMood = "idle" | "happy" | "thinking" | "error"

interface MascotProps {
  mood?: MascotMood
  className?: string
  ariaHidden?: boolean
}

/**
 * QLdraw's detective mascot — a small fox-like sleuth with a hat and a
 * magnifying glass. Decorative by default (aria-hidden); when the mascot
 * carries a message, pair it with visible text instead.
 */
export function Mascot({ mood = "idle", className, ariaHidden = true }: MascotProps) {
  const eyes = mood === "happy" ? (
    <path d="M21 33q3-3 6 0M41 33q3-3 6 0" stroke="currentColor" strokeWidth="2.6" fill="none" strokeLinecap="round" />
  ) : mood === "error" ? (
    <>
      <path d="M20 29l6 6M26 29l-6 6M41 29l6 6M47 29l-6 6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </>
  ) : (
    <>
      <circle cx="24" cy="34" r="3" fill="currentColor" />
      <circle cx="44" cy="34" r="3" fill="currentColor" />
    </>
  )

  const mouth =
    mood === "happy" ? (
      <path d="M29 44q5 6 10 0" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    ) : mood === "thinking" ? (
      <path d="M30 43h8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    ) : mood === "error" ? (
      <path d="M31 45l3 3 3-3" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    ) : (
      <path d="M31 44h6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    )

  const brows =
    mood === "thinking" ? (
      <path d="M20 26q4-3 9-1M39 25q5-2 9 1" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    ) : mood === "error" ? (
      <path d="M20 27q4-1 9 0M39 27q5-1 9 0" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    ) : null

  return (
    <svg
      viewBox="0 0 68 68"
      className={cn("size-10", className)}
      aria-hidden={ariaHidden}
      focusable="false"
    >
      <path
        d="M17 20l6-9 7 7 9-9 9 8 5-6v44a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4V20z"
        fill="var(--ql-signal)"
        fillOpacity="0.08"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M17 24v30a4 4 0 0 0 4 4h26a4 4 0 0 0 4-4V24"
        fill="currentColor"
        fillOpacity="0.06"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M18 18l4-6 6 6zM42 18l4-6 6 6z" fill="currentColor" fillOpacity="0.9" />
      <path d="M17 20h34" stroke="var(--ql-signal)" strokeWidth="2.4" strokeLinecap="round" />
      {brows}
      {eyes}
      {mouth}
      <circle cx="55" cy="14" r="8.5" fill="none" stroke="currentColor" strokeWidth="2.6" />
      <path d="M61 20l5 5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="52.5" cy="11.5" r="2.6" fill="var(--ql-signal)" />
    </svg>
  )
}

export function MascotBubble({
  children,
  className,
  mood = "idle",
}: {
  children: ReactNode
  className?: string
  mood?: MascotMood
}) {
  return (
    <div className={cn("flex items-start gap-3", className)}>
      <Mascot mood={mood} className="mt-0.5 size-12 shrink-0" />
      <div className="comic-border relative rounded-xl bg-card px-4 py-3 text-sm text-card-foreground">
        <svg
          viewBox="0 0 12 12"
          className="absolute top-5 -left-2.5 size-3 -scale-x-100 text-card"
          aria-hidden
        >
          <path d="M0 12L12 0v12H0z" fill="var(--ql-ink)" fillOpacity="0.18" />
          <path d="M1 12L12 1v1L2 12H1z" fill="var(--card)" stroke="none" />
        </svg>
        {children}
      </div>
    </div>
  )
}

export function MascotBadge({
  children,
  className,
  color = "var(--ql-signal)",
}: {
  children: ReactNode
  className?: string
  color?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex rotate-[-2deg] items-center gap-1.5 rounded-full border-2 px-2.5 py-0.5 text-xs font-semibold",
        className
      )}
      style={{ borderColor: color, color }}
    >
      {children}
    </span>
  )
}
