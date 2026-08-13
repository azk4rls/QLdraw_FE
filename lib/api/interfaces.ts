import type {
  UserProfile,
  WorkspaceSummary,
  MemberSummary,
  ProjectSummary,
  ProjectDetail,
  DiagramSummary,
  DiagramDetail,
  CommentThread,
  VersionSummary,
  ActivityItem,
  NotificationItem,
  ShareLinkResult,
  ShareView,
  SqlImportResult,
  MigrateResult,
  SearchResultGroup,
} from "@/lib/api/types"
import type { DatabaseSchema, Dialect } from "@/lib/schema/types"

/** Response envelope matching the API spec (07 §1.2). */
export interface SuccessEnvelope<T> {
  success: true
  data: T
  meta?: Record<string, unknown>
}

export interface ErrorEnvelope {
  success: false
  error: { code: string; message: string; details?: unknown }
}

export type ApiResult<T> = SuccessEnvelope<T> | ErrorEnvelope

export class ApiRequestError extends Error {
  code: string
  details?: unknown
  status?: number
  constructor(code: string, message: string, status?: number, details?: unknown) {
    super(message)
    this.code = code
    this.status = status
    this.details = details
  }
}

export interface AuthApi {
  me(): Promise<UserProfile>
  signIn(email: string, password: string): Promise<UserProfile>
  signInWithMagicLink(email: string): Promise<void>
  signUp(email: string, password: string, name?: string): Promise<UserProfile>
  signOut(): Promise<void>
}

export interface UserApi {
  getMe(): Promise<UserProfile>
  updateMe(patch: Partial<Pick<UserProfile, "name" | "username" | "bio" | "theme">>): Promise<UserProfile>
}

export interface WorkspaceApi {
  list(): Promise<WorkspaceSummary[]>
  create(name: string, slug?: string): Promise<WorkspaceSummary>
  members(workspaceId: string): Promise<MemberSummary[]>
  invite(workspaceId: string, email: string, role: MemberSummary["role"]): Promise<void>
  removeMember(workspaceId: string, userId: string): Promise<void>
}

export interface ProjectApi {
  list(filter?: { workspaceId?: string; shared?: boolean; favorites?: boolean; q?: string }): Promise<ProjectSummary[]>
  create(input: {
    workspaceId: string
    name: string
    description?: string
    templateSlug?: string
    diagramName?: string
  }): Promise<{ project: ProjectSummary; diagram?: DiagramSummary }>
  get(id: string): Promise<ProjectDetail>
  update(id: string, patch: Partial<Pick<ProjectSummary, "name" | "description">>): Promise<ProjectSummary>
  remove(id: string): Promise<void>
  members(id: string): Promise<MemberSummary[]>
}

export interface DiagramApi {
  list(params?: { projectId?: string; shared?: boolean; favorites?: boolean }): Promise<DiagramSummary[]>
  create(input: { projectId: string; name: string; description?: string; templateSlug?: string }): Promise<DiagramDetail>
  get(id: string): Promise<DiagramDetail>
  update(id: string, patch: Partial<Pick<DiagramSummary, "name" | "description" | "dialect">>): Promise<DiagramSummary>
  remove(id: string): Promise<void>
  toggleFavorite(id: string): Promise<boolean>
}

export interface CommentApi {
  list(diagramId: string, anchor?: { objectType?: string; objectId?: string }): Promise<CommentThread[]>
  create(diagramId: string, input: { objectType: string; objectId: string; body: string; mentions?: string[] }): Promise<CommentThread>
  reply(commentId: string, body: string): Promise<CommentThread>
  resolve(commentId: string): Promise<CommentThread>
  reopen(commentId: string): Promise<CommentThread>
  remove(commentId: string): Promise<void>
}

export interface VersionApi {
  list(diagramId: string): Promise<VersionSummary[]>
  restore(diagramId: string, versionId: string, message?: string): Promise<DiagramDetail>
}

export interface ShareApi {
  create(diagramId: string, permission: "viewer" | "commenter" | "editor", expiresAt?: string): Promise<ShareLinkResult>
  resolve(token: string): Promise<ShareView>
}

export interface SqlApi {
  import(text: string, dialect?: Dialect): Promise<SqlImportResult>
  export(schema: DatabaseSchema, dialect: Dialect): Promise<string>
  migrate(a: DatabaseSchema, b: DatabaseSchema, dialect: Dialect): Promise<MigrateResult>
}

export interface TemplateApi {
  list(): Promise<{ slug: string; name: string; description: string; icon?: string; category: string; tableCount: number }[]>
  get(slug: string): Promise<{ slug: string; name: string; description: string; icon?: string; category: string; tableCount: number } | null>
}

export interface SearchApi {
  search(q: string, scope: "global" | "diagram", diagramId?: string): Promise<SearchResultGroup[]>
}

export interface NotificationApi {
  list(): Promise<NotificationItem[]>
  markRead(ids?: string[]): Promise<void>
}

export interface ActivityApi {
  list(filters?: { workspaceId?: string; diagramId?: string }): Promise<ActivityItem[]>
}

export interface FavoriteApi {
  toggle(targetType: "diagram" | "project", targetId: string): Promise<boolean>
}

export interface ApiClient {
  auth: AuthApi
  users: UserApi
  workspaces: WorkspaceApi
  projects: ProjectApi
  diagrams: DiagramApi
  comments: CommentApi
  versions: VersionApi
  sharing: ShareApi
  sql: SqlApi
  templates: TemplateApi
  search: SearchApi
  notifications: NotificationApi
  activity: ActivityApi
  favorites: FavoriteApi
}
