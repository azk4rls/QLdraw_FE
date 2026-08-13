import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Mascot, type MascotMood } from "@/components/mascot/mascot"

export function EmptyState({
  title,
  description,
  action,
  actions,
  mood = "idle",
  className,
  compact = false,
}: {
  title: string
  description?: string
  action?: ReactNode
  actions?: ReactNode
  mood?: MascotMood
  className?: string
  compact?: boolean
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 text-center",
        compact ? "px-4 py-8" : "px-6 py-16",
        className
      )}
    >
      <Mascot mood={mood} className={compact ? "size-12" : "size-20"} />
      <div className="max-w-sm space-y-1">
        <h3 className="text-balance text-base font-semibold">{title}</h3>
        {description && (
          <p className="text-balance text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {action}
      {actions && <div className="flex flex-wrap items-center justify-center gap-2">{actions}</div>}
    </div>
  )
}

export function ErrorState({
  title,
  cause,
  onRetry,
  onBack,
  className,
}: {
  title: string
  cause?: string
  onRetry?: () => void
  onBack?: () => void
  className?: string
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 px-6 py-16 text-center",
        className
      )}
    >
      <Mascot mood="error" className="size-20" />
      <div className="max-w-sm space-y-1">
        <h3 className="text-balance text-base font-semibold">{title}</h3>
        {cause && <p className="text-balance text-sm text-muted-foreground">{cause}</p>}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {onRetry && (
          <button
            onClick={onRetry}
            className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/80"
          >
            Retry
          </button>
        )}
        {onBack && (
          <button
            onClick={onBack}
            className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm font-medium hover:bg-muted"
          >
            Go back
          </button>
        )}
      </div>
    </div>
  )
}
