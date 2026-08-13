export const APP_NAME = "QLdraw"

export const DATA_TYPES = [
  "uuid",
  "serial",
  "bigserial",
  "int",
  "bigint",
  "smallint",
  "text",
  "varchar(255)",
  "char(1)",
  "boolean",
  "date",
  "timestamp",
  "timestamptz",
  "time",
  "interval",
  "numeric(10,2)",
  "real",
  "double precision",
  "json",
  "jsonb",
  "bytea",
  "enum",
] as const

export const CHAPTER_ACCENTS = [
  { name: "ink", value: "oklch(0.45 0.02 60)" },
  { name: "blue", value: "oklch(0.55 0.17 253)" },
  { name: "sage", value: "oklch(0.62 0.08 160)" },
  { name: "clay", value: "oklch(0.6 0.09 40)" },
  { name: "plum", value: "oklch(0.55 0.1 320)" },
] as const

export type SaveState =
  | "saved"
  | "saving"
  | "unsaved"
  | "offline"
  | "reconnecting"
  | "error"

export const SAVE_STATE_LABEL: Record<SaveState, string> = {
  saved: "Saved",
  saving: "Saving…",
  unsaved: "Unsaved changes",
  offline: "Offline — changes stay on this device",
  reconnecting: "Reconnecting…",
  error: "Save failed — retrying",
}

export type ToolMode = "select" | "table" | "relation" | "note" | "comment" | "chapter"

export const TOOL_KEYS: Record<ToolMode, string> = {
  select: "V",
  table: "T",
  relation: "R",
  note: "N",
  comment: "C",
  chapter: "G",
}

export const KEYBOARD_SHORTCUTS: { keys: string; label: string }[] = [
  { keys: "Ctrl/⌘ K", label: "Command Ring" },
  { keys: "Ctrl/⌘ ⇧ P", label: "Command Ring (editor)" },
  { keys: "Ctrl/⌘ Z / ⇧ Z", label: "Undo / redo" },
  { keys: "V T R N C G", label: "Select / table / relation / note / comment / chapter" },
  { keys: "Ctrl/⌘ F", label: "Search schema" },
  { keys: "Ctrl/⌘ G", label: "Fit view" },
  { keys: "Delete / ⌫", label: "Delete selection" },
  { keys: "Ctrl/⌘ D", label: "Duplicate selection" },
  { keys: "Ctrl/⌘ ⇧ L", label: "Lock selection" },
  { keys: "Ctrl/⌘ ⇧ H", label: "Hide selection" },
  { keys: "Escape", label: "Close surface / deselect" },
  { keys: "F", label: "Fullscreen" },
  { keys: "P", label: "Story Mode" },
  { keys: "?", label: "Shortcut cheatsheet" },
]

export type ThemeName = "light" | "dark" | "system" | "paper" | "ink" | "blueprint"

export const THEMES: { value: ThemeName; label: string; description: string }[] = [
  { value: "light", label: "QLdraw Light", description: "Bright paper, ink text." },
  { value: "dark", label: "QLdraw Dark", description: "Low-chroma night mode." },
  { value: "system", label: "System", description: "Follow your OS." },
  { value: "paper", label: "Paper", description: "Warm cream editorial." },
  { value: "ink", label: "Ink", description: "High-contrast drafting." },
  { value: "blueprint", label: "Blueprint", description: "Blue-tinted drafting table." },
]

export const PRESENCE_COLORS = [
  "oklch(0.55 0.17 253)",
  "oklch(0.62 0.09 160)",
  "oklch(0.6 0.09 40)",
  "oklch(0.55 0.1 320)",
  "oklch(0.6 0.15 15)",
]

export const COMMENT_LIMIT = 2000
