import { cn } from "@/lib/utils"

/** Hand-drawn squiggle underline, ink colored. Decorative. */
export function HandDrawn({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 12"
      className={cn("block h-2.5 w-full text-ql-ink", className)}
      aria-hidden
      preserveAspectRatio="none"
    >
      <path
        d="M2 8c12-4 18 4 30 0s18-4 30 0 18 4 28 0 14-2 26 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.8"
      />
    </svg>
  )
}
