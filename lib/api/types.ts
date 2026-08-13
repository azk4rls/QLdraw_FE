import type { DatabaseSchema } from "@/lib/schema/types"
import type { CanvasState } from "@/lib/canvas/types"
import type { ThemeName } from "@/config/constants"

export type Role = "owner" | "admin" | "editor" | "commenter" | "viewer"

export type DiagramRole = "owner" | "admin" | "editor" | "commenter" | "viewer"

export interface UserProfile {
  id: string
  name: string
  email: string
  username?: string
  avatarUrl?: string
  bio?: string
  theme: ThemeName
}

export interface WorkspaceSummary {
  id: string
  name: string
  slug: string
  role: Role
  memberCount: number
  projectCount: number
}

export interface MemberSummary {
  userId: string
  name: string
  email: string
  avatarUrl?: string
  role: Role
}

export interface ProjectSummary {
  id: string
  workspaceId: string
  workspaceName: string
  name: string
  description?: string
  updatedAt: string
  role: Role
  favorite: boolean
  memberCount: number
}

export interface DiagramSummary {
  id: string
  projectId: string
  projectName: string
  workspaceName: string
  name: string
  description?: string
  dialect: string
  revision: number
  updatedAt: string
  favorite: boolean
  lastEditor?: string
}

export interface DiagramPermissions {
  canEdit: boolean
  canComment: boolean
  role: DiagramRole
}

export interface DiagramDetail {
  id: string
  projectId: string
  projectName: string
  workspaceName: string
  name: string
  description?: string
  dialect: string
  revision: number
  schema: DatabaseSchema
  layout: CanvasState
  permissions: DiagramPermissions
  updatedAt: string
}

export interface ProjectDetail extends ProjectSummary {
  diagrams: DiagramSummary[]
  members: MemberSummary[]
}

export interface CommentReply {
  id: string
  authorId: string
  authorName: string
  body: string
  createdAt: string
}

export interface CommentThread {
  id: string
  objectType: string
  objectId: string
  authorId: string
  authorName: string
  body: string
  status: "open" | "resolved"
  createdAt: string
  replies: CommentReply[]
}

export interface VersionSummary {
  id: string
  revision: number
  actorName: string
  action: string
  message?: string
  createdAt: string
  diffSummary: string[]
}

export interface ActivityItem {
  id: string
  actorName: string
  verb: string
  targetType?: string
  targetId?: string
  workspaceName?: string
  projectName?: string
  diagramName?: string
  createdAt: string
}

export interface NotificationItem {
  id: string
  type: string
  title: string
  body?: string
  read: boolean
  createdAt: string
  href?: string
}

export interface ShareLinkResult {
  id: string
  token: string
  permission: string
  expiresAt?: string
}

export interface ShareView {
  name: string
  description?: string
  dialect: string
  schema: DatabaseSchema
  layout: CanvasState
  permission: string
  canComment: boolean
}

export interface SqlImportPreview {
  tables: string[]
  columns: number
  relations: number
  unsupported: string[]
}

export interface SqlImportResult {
  schema: DatabaseSchema
  preview: SqlImportPreview
  warnings: string[]
}

export interface MigrateResult {
  sql: string
  destructive: {
    drops: string[]
    alters: string[]
    warnings: string[]
  }
}

export interface SearchResultItem {
  id: string
  title: string
  subtitle?: string
  href: string
  target?: { tableId?: string; columnId?: string }
}

export interface SearchResultGroup {
  type: "workspace" | "project" | "diagram" | "table" | "column" | "comment"
  title: string
  items: SearchResultItem[]
}
