import { cn } from "@/lib/utils"

const AVATAR_PALETTE = [
  "oklch(0.55 0.17 253)",
  "oklch(0.62 0.09 160)",
  "oklch(0.6 0.09 40)",
  "oklch(0.55 0.1 320)",
  "oklch(0.6 0.15 15)",
]

export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("")
}

export function colorForName(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length]
}

export function Avatar({
  name,
  src,
  color,
  className,
}: {
  name: string
  src?: string
  color?: string
  className?: string
}) {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn("size-7 shrink-0 rounded-full object-cover ring-1 ring-border", className)}
      />
    )
  }
  return (
    <span
      className={cn(
        "inline-flex size-7 shrink-0 items-center justify-center rounded-full text-[0.7rem] font-semibold text-white ring-1 ring-white/20",
        className
      )}
      style={{ backgroundColor: color ?? colorForName(name) }}
      aria-label={name}
    >
      {initialsOf(name)}
    </span>
  )
}

export function AvatarStack({
  names,
  className,
}: {
  names: string[]
  className?: string
}) {
  return (
    <div className={cn("flex -space-x-1.5", className)}>
      {names.slice(0, 4).map((n, i) => (
        <Avatar key={i} name={n} className="ring-2 ring-background" />
      ))}
      {names.length > 4 && (
        <span className="inline-flex size-7 items-center justify-center rounded-full bg-muted text-[0.7rem] font-semibold ring-2 ring-background">
          +{names.length - 4}
        </span>
      )}
    </div>
  )
}
