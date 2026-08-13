"use client"

import { useUi } from "@/stores/ui"
import {
  CheckCircle2,
  Info,
  TriangleAlert,
  XCircle,
  XIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { ComicBurst } from "@/components/comic/comic-burst"

const ICONS = {
  success: CheckCircle2,
  info: Info,
  warning: TriangleAlert,
  error: XCircle,
}

export function Toaster({ align = "bottom-center" }: { align?: "bottom-center" | "bottom-right" }) {
  const { toasts, dismiss } = useUi()
  if (toasts.length === 0) return null
  return (
    <div
      className={cn(
        "pointer-events-none fixed z-[100] flex w-full max-w-sm flex-col gap-2 px-4",
        align === "bottom-center"
          ? "bottom-16 left-1/2 -translate-x-1/2"
          : "right-4 bottom-4 items-end"
      )}
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((t) => {
        const Icon = ICONS[t.type]
        return (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto relative flex w-full items-start gap-3 rounded-lg bg-popover p-3 pr-9 text-sm text-popover-foreground shadow-elevated ring-1 ring-foreground/10",
              t.comic && "border-2 border-ql-accent/40"
            )}
          >
            {t.comic ? (
              <ComicBurst className="size-8 shrink-0" label={t.title} />
            ) : (
              <Icon
                className={cn(
                  "mt-0.5 size-4 shrink-0",
                  t.type === "success" && "text-emerald-600",
                  t.type === "info" && "text-muted-foreground",
                  t.type === "warning" && "text-ql-signal",
                  t.type === "error" && "text-destructive"
                )}
              />
            )}
            <div className="min-w-0 space-y-0.5">
              <p className="font-medium">{t.title}</p>
              {t.description && (
                <p className="text-xs text-muted-foreground">{t.description}</p>
              )}
            </div>
            <button
              onClick={() => dismiss(t.id)}
              className="absolute top-2.5 right-2 rounded-md p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Dismiss"
            >
              <XIcon className="size-3.5" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
