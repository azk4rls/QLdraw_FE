import type {
  ApiClient,
  AuthApi,
  UserApi,
  WorkspaceApi,
  ProjectApi,
  DiagramApi,
  CommentApi,
  VersionApi,
  ShareApi,
  SqlApi,
  TemplateApi,
  SearchApi,
  NotificationApi,
  ActivityApi,
  FavoriteApi,
} from "@/lib/api/interfaces"
import type {
  UserProfile,
  WorkspaceSummary,
  MemberSummary,
  ProjectSummary,
  ProjectDetail,
  DiagramSummary,
  DiagramDetail,
  CommentThread,
  CommentReply,
  VersionSummary,
  ActivityItem,
  NotificationItem,
  ShareLinkResult,
  ShareView,
  SqlImportResult,
  MigrateResult,
  SearchResultGroup,
  SearchResultItem,
} from "@/lib/api/types"
import type { Dialect } from "@/lib/schema/types"
import {
  initialMockState,
  toDiagramSummary,
  toDiagramDetail,
  type MockState,
  type MockDiagram,
} from "@/lib/mock/seed"
import { exportSchema, parseCreateTables } from "@/lib/schema/sql"
import { diffSchemas } from "@/lib/schema/diff"
import { emptySchema, newId } from "@/lib/schema/commands"
import { TEMPLATE_CASES, cloneTemplateSchema, getTemplate } from "@/lib/mock/templates"

const delay = (ms = 200) => new Promise<void>((res) => setTimeout(res, ms))

let uidCounter = 1
function nextUid(): string {
  uidCounter += 1
  return `mock_${Date.now().toString(36)}_${uidCounter.toString(36)}`
}

export class MockApi implements ApiClient {
  state: MockState
  sessionUserId: string
  shareLinks: Map<string, ShareLinkResult & { diagramId: string }> = new Map()

  constructor() {
    this.state = initialMockState()
    this.sessionUserId = this.state.currentUserId
  }

  /* -------------------------------- helpers ------------------------------- */

  private me(): UserProfile {
    return this.state.users[this.sessionUserId]
  }

  private project(id: string) {
    const p = this.state.projects.find((x) => x.id === id)
    if (!p) throw notFound("project")
    return p
  }

  private diagram(id: string) {
    const d = this.state.diagrams.find((x) => x.id === id)
    if (!d) throw notFound("diagram")
    return d
  }

  private async latency<T>(fn: () => T | Promise<T>): Promise<T> {
    await delay(120 + Math.random() * 180)
    return fn()
  }

  /* -------------------------------- auth -------------------------------- */

  auth: AuthApi = {
    me: async () => this.latency(() => this.me()),
    signIn: async (email, _password) =>
      this.latency(() => {
        const existing = Object.values(this.state.users).find((u) => u.email === email)
        if (existing) {
          this.sessionUserId = existing.id
          return existing
        }
        const user: UserProfile = {
          id: `u_${nextUid()}`,
          name: email.split("@")[0],
          email,
          theme: "light",
        }
        this.state.users[user.id] = user
        this.sessionUserId = user.id
        return user
      }),
    signInWithMagicLink: async (_email) => {
      await delay(300)
    },
    signUp: async (email, _password, name) =>
      this.latency(() => {
        const user: UserProfile = {
          id: `u_${nextUid()}`,
          name: name ?? email.split("@")[0],
          email,
          theme: "light",
        }
        this.state.users[user.id] = user
        this.sessionUserId = user.id
        return user
      }),
    signOut: async () => {
      this.sessionUserId = this.state.currentUserId
      await delay(100)
    },
  }

  /* -------------------------------- users -------------------------------- */

  users: UserApi = {
    getMe: async () => this.latency(() => this.me()),
    updateMe: async (patch) =>
      this.latency(() => {
        const u = this.me()
        const updated = { ...u, ...patch }
        this.state.users[u.id] = updated
        return updated
      }),
  }

  /* ------------------------------ workspaces ------------------------------ */

  workspaces: WorkspaceApi = {
    list: async () => this.latency(() => this.state.workspaces),
    create: async (name, slug) =>
      this.latency(() => {
        const ws: WorkspaceSummary = {
          id: `ws_${nextUid()}`,
          name,
          slug: slug ?? name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          role: "owner",
          memberCount: 1,
          projectCount: 0,
        }
        this.state.workspaces.push(ws)
        return ws
      }),
    members: async (workspaceId) =>
      this.latency(() => this.state.workspaceMembers[workspaceId] ?? []),
    invite: async (workspaceId, email, role) => {
      await delay()
      const list = this.state.workspaceMembers[workspaceId] ?? []
      const existing = Object.values(this.state.users).find((u) => u.email === email)
      if (existing && !list.some((m) => m.userId === existing.id)) {
        list.push({
          userId: existing.id,
          name: existing.name,
          email: existing.email,
          role,
        })
      }
      this.state.workspaceMembers[workspaceId] = list
    },
    removeMember: async (workspaceId, userId) => {
      await delay()
      this.state.workspaceMembers[workspaceId] = (this.state.workspaceMembers[workspaceId] ?? []).filter(
        (m) => m.userId !== userId
      )
    },
  }

  /* -------------------------------- projects ------------------------------ */

  projects: ProjectApi = {
    list: async (filter) =>
      this.latency(() => {
        let items = [...this.state.projects]
        if (filter?.workspaceId) items = items.filter((p) => p.workspaceId === filter.workspaceId)
        if (filter?.shared) items = items.filter((p) => !p.favorite && p.role !== "owner")
        if (filter?.favorites) items = items.filter((p) => this.state.favorites.has(`project:${p.id}`))
        if (filter?.q) {
          const q = filter.q.toLowerCase()
          items = items.filter((p) => p.name.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q))
        }
        return items
      }),
    create: async (input) =>
      this.latency(() => {
        const ws = this.state.workspaces.find((w) => w.id === input.workspaceId)
        const project: MockProjectForCreate = {
          id: `p_${nextUid()}`,
          workspaceId: input.workspaceId,
          workspaceName: ws?.name ?? "Workspace",
          name: input.name,
          description: input.description,
          updatedAt: new Date().toISOString(),
          role: "owner",
          favorite: false,
          memberCount: 1,
          members: [
            {
              userId: this.sessionUserId,
              name: this.me().name,
              email: this.me().email,
              role: "owner",
            },
          ],
        }
        const projectSummary = toProjectSummary(project)
        this.state.projects.push(project)
        let diagram: DiagramSummary | undefined
        if (input.templateSlug) {
          const template = getTemplate(input.templateSlug)
          const detail = this.createDiagramFromTemplate({
            projectId: project.id,
            name: input.diagramName ?? template?.name ?? "New diagram",
            templateSlug: input.templateSlug,
          })
          diagram = toDiagramSummaryFromDetail(detail, project)
        }
        return { project: projectSummary, diagram }
      }),
    get: async (id) =>
      this.latency(() => {
        const p = this.project(id)
        const diagrams = this.state.diagrams
          .filter((d) => d.projectId === id)
          .map((d) => toDiagramSummary(d, p))
        return { ...toProjectSummary(p), diagrams, members: p.members }
      }),
    update: async (id, patch) =>
      this.latency(() => {
        const p = this.project(id)
        Object.assign(p, patch)
        return toProjectSummary(p)
      }),
    remove: async (id) => {
      await delay()
      this.state.projects = this.state.projects.filter((p) => p.id !== id)
    },
    members: async (id) => this.latency(() => this.project(id).members),
  }

  /* -------------------------------- diagrams ------------------------------ */

  diagrams: DiagramApi = {
    list: async (params) =>
      this.latency(() => {
        let items = [...this.state.diagrams]
        if (params?.projectId) items = items.filter((d) => d.projectId === params.projectId)
        if (params?.favorites) items = items.filter((d) => this.state.favorites.has(`diagram:${d.id}`))
        return items.map((d) => toDiagramSummary(d, this.project(d.projectId)))
      }),
    create: async (input) =>
      this.latency(() => {
        const project = this.project(input.projectId)
        const detail = this.createDiagramFromTemplate({
          projectId: input.projectId,
          name: input.name,
          templateSlug: input.templateSlug,
        })
        return detail
      }),
    get: async (id) =>
      this.latency(() => {
        const d = this.diagram(id)
        return toDiagramDetail(d, this.project(d.projectId))
      }),
    update: async (id, patch) =>
      this.latency(() => {
        const d = this.diagram(id)
        Object.assign(d, patch)
        d.updatedAt = new Date().toISOString()
        return toDiagramSummary(d, this.project(d.projectId))
      }),
    remove: async (id) => {
      await delay()
      this.state.diagrams = this.state.diagrams.filter((d) => d.id !== id)
    },
    toggleFavorite: async (id) =>
      this.latency(() => {
        const key = `diagram:${id}`
        const has = this.state.favorites.has(key)
        if (has) this.state.favorites.delete(key)
        else this.state.favorites.add(key)
        return !has
      }),
  }

  /* -------------------------------- comments ------------------------------ */

  comments: CommentApi = {
    list: async (diagramId, anchor) =>
      this.latency(() => {
        let items = this.state.comments[diagramId] ?? []
        if (anchor?.objectType && anchor.objectId) {
          items = items.filter(
            (c) => c.objectType === anchor.objectType && c.objectId === anchor.objectId
          )
        }
        return items
      }),
    create: async (diagramId, input) =>
      this.latency(() => {
        const thread: CommentThread = {
          id: `cm_${nextUid()}`,
          objectType: input.objectType,
          objectId: input.objectId,
          authorId: this.sessionUserId,
          authorName: this.me().name,
          body: input.body,
          status: "open",
          createdAt: new Date().toISOString(),
          replies: [],
        }
        this.state.comments[diagramId] = [...(this.state.comments[diagramId] ?? []), thread]
        return thread
      }),
    reply: async (commentId, body) =>
      this.latency(() => {
        const thread = this.findThread(commentId)
        const reply: CommentReply = {
          id: `cr_${nextUid()}`,
          authorId: this.sessionUserId,
          authorName: this.me().name,
          body,
          createdAt: new Date().toISOString(),
        }
        thread.replies = [...thread.replies, reply]
        return thread
      }),
    resolve: async (commentId) =>
      this.latency(() => {
        const thread = this.findThread(commentId)
        thread.status = "resolved"
        return thread
      }),
    reopen: async (commentId) =>
      this.latency(() => {
        const thread = this.findThread(commentId)
        thread.status = "open"
        return thread
      }),
    remove: async (commentId) => {
      await delay()
      for (const diagramId of Object.keys(this.state.comments)) {
        this.state.comments[diagramId] = this.state.comments[diagramId].filter(
          (c) => c.id !== commentId
        )
      }
    },
  }

  private findThread(commentId: string): CommentThread {
    for (const list of Object.values(this.state.comments)) {
      const t = list.find((c) => c.id === commentId)
      if (t) return t
    }
    throw notFound("comment")
  }

  /* -------------------------------- versions ------------------------------ */

  versions: VersionApi = {
    list: async (diagramId) =>
      this.latency(() => this.state.versions[diagramId] ?? []),
    restore: async (diagramId, versionId, message) =>
      this.latency(() => {
        const d = this.diagram(diagramId)
        const version = (this.state.versions[diagramId] ?? []).find((v) => v.id === versionId)
        d.revision += 1
        const next: VersionSummary = {
          id: `v_${nextUid()}`,
          revision: d.revision,
          actorName: this.me().name,
          action: "restore",
          message: message ?? `Restored to revision ${version?.revision ?? "?"}`,
          createdAt: new Date().toISOString(),
          diffSummary: version?.diffSummary ?? [],
        }
        this.state.versions[diagramId] = [next, ...(this.state.versions[diagramId] ?? [])]
        d.updatedAt = new Date().toISOString()
        return toDiagramDetail(d, this.project(d.projectId))
      }),
  }

  /* -------------------------------- sharing ------------------------------- */

  sharing: ShareApi = {
    create: async (diagramId, permission, expiresAt) =>
      this.latency(() => {
        const token = Array.from({ length: 32 }, () =>
          Math.floor(Math.random() * 16).toString(16)
        ).join("")
        const link: ShareLinkResult & { diagramId: string } = {
          id: `sl_${nextUid()}`,
          token,
          permission,
          expiresAt,
          diagramId,
        }
        this.shareLinks.set(link.id, link)
        return link
      }),
    resolve: async (token) =>
      this.latency(() => {
        const link = [...this.shareLinks.values()].find((l) => l.token === token)
        if (!link) throw new Error("This link is no longer valid.")
        const d = this.diagram(link.diagramId)
        const view: ShareView = {
          name: d.name,
          description: d.description,
          dialect: d.dialect,
          schema: d.schema,
          layout: d.layout,
          permission: link.permission,
          canComment: link.permission === "commenter" || link.permission === "editor",
        }
        return view
      }),
  }

  /* --------------------------------- sql --------------------------------- */

  sql: SqlApi = {
    import: async (text, dialect) => {
      const { schema, warnings } = parseCreateTables(text, dialect ?? "postgresql")
      return {
        schema,
        preview: {
          tables: schema.tables.map((t) => t.name),
          columns: schema.tables.reduce((n, t) => n + t.columns.length, 0),
          relations: schema.relations.length,
          unsupported: warnings,
        },
        warnings,
      }
    },
    export: async (schema, dialect) => exportSchema(schema, dialect),
    migrate: async (a, b, dialect) => {
      const diff = diffSchemas(a, b)
      const drops = diff.tablesRemoved.map((t) => `DROP TABLE ${t.name};`)
      const alters = diff.tablesChanged
        .filter((t) => t.columnAdded.length)
        .map((t) => `ALTER TABLE ${t.name} ADD COLUMN ${t.columnAdded.map((c) => `${c.name} ${c.dataType}`).join(", ")};`)
      const warnings = diff.summary.slice(0, 5)
      const sql = [
        "-- QLdraw migration proposal",
        "-- Review before applying — migrations are never applied automatically.",
        ...drops,
        ...alters,
      ].join("\n")
      return { sql, destructive: { drops, alters, warnings } }
    },
  }

  /* ------------------------------- templates ------------------------------ */

  templates: TemplateApi = {
    list: async () =>
      this.latency(() =>
        TEMPLATE_CASES.map((t) => ({
          slug: t.slug,
          name: t.name,
          description: t.description,
          icon: t.icon,
          category: t.category,
          tableCount: t.schema.tables.length,
        }))
      ),
    get: async (slug) =>
      this.latency(() => {
        const t = getTemplate(slug)
        if (!t) return null
        return {
          slug: t.slug,
          name: t.name,
          description: t.description,
          icon: t.icon,
          category: t.category,
          tableCount: t.schema.tables.length,
        }
      }),
  }

  /* -------------------------------- search ------------------------------- */

  search: SearchApi = {
    search: async (q, scope, diagramId) =>
      this.latency(() => {
        const query = q.trim().toLowerCase()
        if (!query) return []
        const groups: SearchResultGroup[] = []
        const push = (type: SearchResultGroup["type"], title: string, items: SearchResultItem[]) => {
          if (items.length) groups.push({ type, title, items })
        }

        push(
          "workspace",
          "Workspaces",
          this.state.workspaces
            .filter((w) => w.name.toLowerCase().includes(query) || w.slug.includes(query))
            .map((w) => ({ id: w.id, title: w.name, href: "/dashboard" }))
        )
        push(
          "project",
          "Projects",
          this.state.projects
            .filter((p) => p.name.toLowerCase().includes(query) || p.description?.toLowerCase().includes(query))
            .map((p) => ({ id: p.id, title: p.name, subtitle: p.workspaceName, href: `/projects/${p.id}` }))
        )
        const scopedDiagrams = scope === "diagram" && diagramId
          ? this.state.diagrams.filter((d) => d.id === diagramId)
          : this.state.diagrams
        push(
          "diagram",
          "Diagrams",
          scopedDiagrams
            .filter((d) => d.name.toLowerCase().includes(query))
            .map((d) => ({ id: d.id, title: d.name, subtitle: this.project(d.projectId).name, href: `/diagram/${d.id}` }))
        )

        const tableItems: SearchResultItem[] = []
        const columnItems: SearchResultItem[] = []
        for (const d of scopedDiagrams) {
          for (const t of d.schema.tables) {
            if (t.name.toLowerCase().includes(query)) {
              tableItems.push({
                id: t.id,
                title: t.name,
                subtitle: `${d.name} · table`,
                href: `/diagram/${d.id}`,
                target: { tableId: t.id },
              })
            }
            for (const c of t.columns) {
              if (c.name.toLowerCase().includes(query)) {
                columnItems.push({
                  id: c.id,
                  title: c.name,
                  subtitle: `${t.name} · ${d.name}`,
                  href: `/diagram/${d.id}`,
                  target: { tableId: t.id, columnId: c.id },
                })
              }
            }
          }
        }
        push("table", "Tables", tableItems.slice(0, 6))
        push("column", "Columns", columnItems.slice(0, 8))
        return groups
      }),
  }

  /* ----------------------------- notifications ---------------------------- */

  notifications: NotificationApi = {
    list: async () => this.latency(() => this.state.notifications),
    markRead: async (ids) => {
      await delay(80)
      this.state.notifications = this.state.notifications.map((n) =>
        !ids || ids.includes(n.id) ? { ...n, read: true } : n
      )
    },
  }

  /* ------------------------------- activity ------------------------------- */

  activity: ActivityApi = {
    list: async (filters) =>
      this.latency(() => {
        let items = [...this.state.activity]
        if (filters?.diagramId) items = items.filter((a) => a.diagramName?.toLowerCase().includes(filters.diagramId!))
        return items
      }),
  }

  /* ------------------------------- favorites ------------------------------ */

  favorites: FavoriteApi = {
    toggle: async (targetType, targetId) =>
      this.latency(() => {
        const key = `${targetType}:${targetId}`
        const has = this.state.favorites.has(key)
        if (has) this.state.favorites.delete(key)
        else this.state.favorites.add(key)
        return !has
      }),
  }

  /* ---------------------------- private helpers --------------------------- */

  private createDiagramFromTemplate(input: {
    projectId: string
    name: string
    templateSlug?: string
    description?: string
  }): DiagramDetail {
    const template = input.templateSlug ? getTemplate(input.templateSlug) : undefined
    const schema = template
      ? cloneTemplateSchema(template)
      : emptySchema()
    const diagram: MockDiagram = {
      id: `d_${nextUid()}`,
      projectId: input.projectId,
      name: input.name,
      description: input.description,
      dialect: "postgresql",
      revision: 1,
      updatedAt: new Date().toISOString(),
      lastEditor: this.me().name,
      schema,
      layout: { tablePositions: {}, tableSizes: {}, notePositions: {}, collapsed: [], hidden: [] },
    }
    this.state.diagrams.push(diagram)
    this.state.comments[diagram.id] = []
    this.state.versions[diagram.id] = []
    return toDiagramDetail(diagram, this.project(input.projectId))
  }
}

interface MockProjectForCreate {
  id: string
  workspaceId: string
  workspaceName: string
  name: string
  description?: string
  updatedAt: string
  role: "owner"
  favorite: boolean
  memberCount: number
  members: MemberSummary[]
}

function toProjectSummary(p: { id: string; workspaceId: string; workspaceName: string; name: string; description?: string; updatedAt: string; role: MemberSummary["role"]; favorite: boolean; memberCount: number }): ProjectSummary {
  return {
    id: p.id,
    workspaceId: p.workspaceId,
    workspaceName: p.workspaceName,
    name: p.name,
    description: p.description,
    updatedAt: p.updatedAt,
    role: p.role,
    favorite: p.favorite,
    memberCount: p.memberCount,
  }
}

function toDiagramSummaryFromDetail(detail: DiagramDetail, project: ProjectSummary): DiagramSummary {
  return {
    id: detail.id,
    projectId: detail.projectId,
    projectName: detail.projectName,
    workspaceName: detail.workspaceName,
    name: detail.name,
    description: detail.description,
    dialect: detail.dialect,
    revision: detail.revision,
    updatedAt: detail.updatedAt,
    favorite: false,
    lastEditor: undefined,
  }
}

function notFound(resource: string) {
  return new Error(`${resource} not found`)
}

/** Singleton used by the app until a real API is wired in. */
export const api: ApiClient = new MockApi()
