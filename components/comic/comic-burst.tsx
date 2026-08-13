import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** Signal-red burst for significant success moments (case solved, restore). */
export function ComicBurst({
  children,
  className,
  label,
}: {
  children?: ReactNode
  className?: string
  label?: string
}) {
  return (
    <div
      className={cn(
        "relative inline-flex items-center justify-center px-5 py-2.5 text-sm font-semibold text-ql-signal-foreground",
        className
      )}
      role="status"
      aria-label={label ?? "Success"}
    >
      <svg
        viewBox="0 0 100 100"
        className="absolute inset-0 size-full text-ql-signal"
        aria-hidden
      >
        <path
          d="M50 3L62 18 82 12 78 33 98 40 84 58 96 78 74 76 68 96 50 84 32 96 26 76 4 78 16 58 2 40 22 33 18 12 38 18z"
          fill="currentColor"
          fillOpacity="0.92"
          stroke="var(--ql-ink)"
          strokeOpacity="0.35"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
      <span className="relative z-10 px-3 text-center">{children}</span>
    </div>
  )
}
