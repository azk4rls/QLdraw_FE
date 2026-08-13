import { cn } from "@/lib/utils"
import { Mascot } from "@/components/mascot/mascot"

export function Logo({
  className,
  withWordmark = true,
  size = "md",
}: {
  className?: string
  withWordmark?: boolean
  size?: "sm" | "md" | "lg"
}) {
  const sizes = {
    sm: "size-5",
    md: "size-6",
    lg: "size-8",
  }
  const textSizes = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-xl",
  }
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span className={cn("text-ql-accent", sizes[size])}>
        <Mascot className="size-full" mood="happy" />
      </span>
      {withWordmark && (
        <span
          className={cn(
            "font-display font-semibold tracking-tight text-foreground",
            textSizes[size]
          )}
        >
          QL<span className="text-ql-accent">draw</span>
        </span>
      )}
    </span>
  )
}
