let counter = 0

export function uid(prefix = "id"): string {
  counter += 1
  const rand = Math.random().toString(36).slice(2, 8)
  return `${prefix}_${Date.now().toString(36)}${rand}${counter.toString(36)}`
}

export function cuid(): string {
  return uid("c")
}
