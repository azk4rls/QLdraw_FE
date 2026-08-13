import type { DatabaseSchema, Table } from "@/lib/schema/types"
import type { CanvasState } from "@/lib/canvas/types"
import type {
  UserProfile,
  WorkspaceSummary,
  MemberSummary,
  ProjectSummary,
  DiagramSummary,
  DiagramDetail,
  CommentThread,
  VersionSummary,
  ActivityItem,
  NotificationItem,
} from "@/lib/api/types"
import { cloneTemplateSchema, getTemplate } from "@/lib/mock/templates"
import { emptyCanvasState } from "@/lib/canvas/types"

export interface MockDiagram {
  id: string
  projectId: string
  name: string
  description?: string
  dialect: string
  revision: number
  updatedAt: string
  lastEditor?: string
  schema: DatabaseSchema
  layout: CanvasState
}

export interface MockProject extends ProjectSummary {
  members: MemberSummary[]
}

export interface MockState {
  currentUserId: string
  users: Record<string, UserProfile>
  workspaces: WorkspaceSummary[]
  workspaceMembers: Record<string, MemberSummary[]>
  projects: MockProject[]
  diagrams: MockDiagram[]
  favorites: Set<string>
  comments: Record<string, CommentThread[]>
  versions: Record<string, VersionSummary[]>
  notifications: NotificationItem[]
  activity: ActivityItem[]
}

const now = () => new Date().toISOString()
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()
const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString()

const ME = "u_me"
const RILEY = "u_riley"
const SAM = "u_sam"
const MORGAN = "u_morgan"

function users(): Record<string, UserProfile> {
  return {
    [ME]: {
      id: ME,
      name: "Quinn Lee",
      email: "quinn@qldraw.dev",
      username: "quinn",
      theme: "light",
      bio: "Designs schemas, tells their stories.",
    },
    [RILEY]: {
      id: RILEY,
      name: "Riley Park",
      email: "riley@northwind.studio",
      username: "riley",
      theme: "system",
    },
    [SAM]: {
      id: SAM,
      name: "Sam Rivera",
      email: "sam@northwind.studio",
      username: "sam",
      theme: "paper",
    },
    [MORGAN]: {
      id: MORGAN,
      name: "Morgan Chen",
      email: "morgan@northwind.studio",
      username: "morgan",
      theme: "ink",
    },
  }
}

const personal = "ws_personal"
const northwind = "ws_northwind"

function workspaces(): WorkspaceSummary[] {
  return [
    {
      id: personal,
      name: "Personal",
      slug: "personal",
      role: "owner",
      memberCount: 1,
      projectCount: 1,
    },
    {
      id: northwind,
      name: "Northwind Studio",
      slug: "northwind-studio",
      role: "admin",
      memberCount: 4,
      projectCount: 2,
    },
  ]
}

function memberships(): Record<string, MemberSummary[]> {
  const u = users()
  return {
    [personal]: [{ userId: ME, name: u[ME].name, email: u[ME].email, role: "owner" }],
    [northwind]: [
      { userId: ME, name: u[ME].name, email: u[ME].email, role: "admin" },
      { userId: RILEY, name: u[RILEY].name, email: u[RILEY].email, role: "editor" },
      { userId: SAM, name: u[SAM].name, email: u[SAM].email, role: "editor" },
      { userId: MORGAN, name: u[MORGAN].name, email: u[MORGAN].email, role: "viewer" },
    ],
  }
}

/* ------------------------- diagram schema fixtures ------------------------ */

function layTables(tables: Table[], startX = 80, startY = 80): CanvasState {
  const canvas = emptyCanvasState()
  const maxColumns = 3
  tables.forEach((t, i) => {
    const col = i % maxColumns
    const row = Math.floor(i / maxColumns)
    canvas.tablePositions[t.id] = {
      x: startX + col * 340,
      y: startY + row * 260,
    }
  })
  return canvas
}

function makeStorefrontDiagram(): MockDiagram {
  const template = getTemplate("e-commerce")!
  const schema = cloneTemplateSchema(template)
  const layout = layTables(schema.tables)
  layout.notePositions = {
    [schema.notes[0].id]: { x: 80, y: 80 + Math.ceil(schema.tables.length / 3) * 260 },
  }
  return {
    id: "d_storefront",
    projectId: "p_personal",
    name: "Storefront",
    description: "The full e-commerce domain for Acme.",
    dialect: "postgresql",
    revision: 42,
    updatedAt: hoursAgo(2),
    lastEditor: "Riley Park",
    schema,
    layout,
  }
}

function makeFulfillmentDiagram(): MockDiagram {
  const template = getTemplate("inventory")!
  const schema = cloneTemplateSchema(template)
  const layout = layTables(schema.tables)
  return {
    id: "d_fulfillment",
    projectId: "p_fulfillment",
    name: "Fulfillment & Stock",
    description: "Warehouse stock movements.",
    dialect: "postgresql",
    revision: 17,
    updatedAt: daysAgo(1),
    lastEditor: "Sam Rivera",
    schema,
    layout,
  }
}

function makePlatformDiagram(): MockDiagram {
  const template = getTemplate("social")!
  const schema = cloneTemplateSchema(template)
  const layout = layTables(schema.tables)
  return {
    id: "d_platform",
    projectId: "p_platform",
    name: "Content Platform",
    description: "Posts, comments and follows.",
    dialect: "postgresql",
    revision: 9,
    updatedAt: daysAgo(3),
    lastEditor: "Morgan Chen",
    schema,
    layout,
  }
}

function makeGamesDiagram(): MockDiagram {
  const template = getTemplate("game-backend")!
  const schema = cloneTemplateSchema(template)
  const layout = layTables(schema.tables)
  return {
    id: "d_games",
    projectId: "p_personal",
    name: "Matchmaking",
    description: "Players, matches and composite keys.",
    dialect: "postgresql",
    revision: 3,
    updatedAt: daysAgo(5),
    lastEditor: "Quinn Lee",
    schema,
    layout,
  }
}

/* ------------------------------- projects -------------------------------- */

function makeProjects(): MockProject[] {
  const personalProject: MockProject = {
    id: "p_personal",
    workspaceId: personal,
    workspaceName: "Personal",
    name: "Acme",
    description: "Personal experiments and side projects.",
    updatedAt: hoursAgo(2),
    role: "owner",
    favorite: true,
    memberCount: 1,
    members: memberships()[personal],
  }
  const fulfillment: MockProject = {
    id: "p_fulfillment",
    workspaceId: northwind,
    workspaceName: "Northwind Studio",
    name: "Fulfillment",
    description: "Warehousing and stock movement.",
    updatedAt: daysAgo(1),
    role: "editor",
    favorite: false,
    memberCount: 4,
    members: memberships()[northwind],
  }
  const platform: MockProject = {
    id: "p_platform",
    workspaceId: northwind,
    workspaceName: "Northwind Studio",
    name: "Content Platform",
    description: "The publishing arm.",
    updatedAt: daysAgo(3),
    role: "editor",
    favorite: false,
    memberCount: 4,
    members: memberships()[northwind],
  }
  return [personalProject, fulfillment, platform]
}

/* ------------------------------- comments -------------------------------- */

function makeComments(): Record<string, CommentThread[]> {
  const storefrontTables = getDiagramTables("d_storefront")
  const ordersId = storefrontTables.find((t) => t.name === "orders")?.id ?? "x"
  const usersId = storefrontTables.find((t) => t.name === "users")?.id ?? "x"
  return {
    d_storefront: [
      {
        id: "cm_1",
        objectType: "table",
        objectId: ordersId,
        authorId: RILEY,
        authorName: "Riley Park",
        body: "Should we split refunded orders into a separate status?",
        status: "open",
        createdAt: daysAgo(1),
        replies: [
          {
            id: "cr_1",
            authorId: ME,
            authorName: "Quinn Lee",
            body: "Good idea — maybe a payments.status instead so we keep order history.",
            createdAt: hoursAgo(20),
          },
        ],
      },
      {
        id: "cm_2",
        objectType: "table",
        objectId: usersId,
        authorId: SAM,
        authorName: "Sam Rivera",
        body: "Adding GDPR fields: consent flags and account_deleted_at.",
        status: "resolved",
        createdAt: daysAgo(4),
        replies: [],
      },
    ],
    d_fulfillment: [],
    d_platform: [],
    d_games: [],
  }
}

function getDiagramTables(diagramId: string): Table[] {
  const diagram = seedDiagrams().find((d) => d.id === diagramId)
  return diagram?.schema.tables ?? []
}

/* ------------------------------- versions -------------------------------- */

function makeVersions(): Record<string, VersionSummary[]> {
  return {
    d_storefront: [
      {
        id: "v_1",
        revision: 40,
        actorName: "Riley Park",
        action: "column.update",
        message: "Renamed price_amount to price for clarity",
        createdAt: hoursAgo(26),
        diffSummary: ["Changed column price_amount → price on products"],
      },
      {
        id: "v_2",
        revision: 41,
        actorName: "Quinn Lee",
        action: "table.create",
        message: "Added payments table",
        createdAt: hoursAgo(6),
        diffSummary: ["Added table payments"],
      },
      {
        id: "v_3",
        revision: 42,
        actorName: "Riley Park",
        action: "relation.create",
        message: "Payments → orders",
        createdAt: hoursAgo(2),
        diffSummary: ["Added relation payments → orders"],
      },
    ],
    d_fulfillment: [],
    d_platform: [],
    d_games: [],
  }
}

/* ------------------------------ notifications ----------------------------- */

function makeNotifications(): NotificationItem[] {
  return [
    {
      id: "n_1",
      type: "comment",
      title: "Riley commented on orders",
      body: "Should we split refunded orders into a separate status?",
      read: false,
      createdAt: daysAgo(1),
      href: "/diagram/d_storefront",
    },
    {
      id: "n_2",
      type: "mention",
      title: "Sam mentioned you in Storefront",
      body: "@quinn can you review the new users columns?",
      read: false,
      createdAt: daysAgo(2),
      href: "/diagram/d_storefront",
    },
    {
      id: "n_3",
      type: "versioned",
      title: "New version: revision 42",
      body: "Storefront · Payments → orders",
      read: true,
      createdAt: hoursAgo(2),
      href: "/diagram/d_storefront",
    },
    {
      id: "n_4",
      type: "invite",
      title: "Morgan joined Northwind Studio",
      body: "Morgan Chen accepted your invitation.",
      read: true,
      createdAt: daysAgo(6),
      href: "/team",
    },
  ]
}

/* -------------------------------- activity -------------------------------- */

function makeActivity(): ActivityItem[] {
  return [
    { id: "a_1", actorName: "Riley Park", verb: "commented", targetType: "table", targetId: "orders", diagramName: "Storefront", workspaceName: "Personal", createdAt: daysAgo(1) },
    { id: "a_2", actorName: "Quinn Lee", verb: "created", targetType: "table", targetId: "payments", diagramName: "Storefront", workspaceName: "Personal", createdAt: hoursAgo(6) },
    { id: "a_3", actorName: "Sam Rivera", verb: "moved", targetType: "table", targetId: "warehouses", diagramName: "Fulfillment & Stock", workspaceName: "Northwind Studio", createdAt: daysAgo(1) },
    { id: "a_4", actorName: "Riley Park", verb: "versioned", targetType: "diagram", targetId: "Storefront", diagramName: "Storefront", workspaceName: "Personal", createdAt: hoursAgo(2) },
    { id: "a_5", actorName: "Morgan Chen", verb: "created", targetType: "diagram", targetId: "Content Platform", diagramName: "Content Platform", workspaceName: "Northwind Studio", createdAt: daysAgo(3) },
    { id: "a_6", actorName: "Quinn Lee", verb: "resolved", targetType: "comment", targetId: "users", diagramName: "Storefront", workspaceName: "Personal", createdAt: daysAgo(4) },
  ]
}

/* ------------------------------ diagram list ------------------------------ */

export function seedDiagrams(): MockDiagram[] {
  return [
    makeStorefrontDiagram(),
    makeFulfillmentDiagram(),
    makePlatformDiagram(),
    makeGamesDiagram(),
  ]
}

function toDiagramSummary(d: MockDiagram, project: MockProject): DiagramSummary {
  return {
    id: d.id,
    projectId: d.projectId,
    projectName: project.name,
    workspaceName: project.workspaceName,
    name: d.name,
    description: d.description,
    dialect: d.dialect,
    revision: d.revision,
    updatedAt: d.updatedAt,
    favorite: false,
    lastEditor: d.lastEditor,
  }
}

function toDiagramDetail(d: MockDiagram, project: MockProject): DiagramDetail {
  return {
    id: d.id,
    projectId: d.projectId,
    projectName: project.name,
    workspaceName: project.workspaceName,
    name: d.name,
    description: d.description,
    dialect: d.dialect,
    revision: d.revision,
    schema: d.schema,
    layout: d.layout,
    permissions: { canEdit: true, canComment: true, role: "editor" },
    updatedAt: d.updatedAt,
  }
}

export function initialMockState(): MockState {
  const diagrams = seedDiagrams()
  const projects = makeProjects()
  const diagramById = new Map(diagrams.map((d) => [d.id, d]))
  const favorites = new Set<string>()

  const state: MockState = {
    currentUserId: ME,
    users: users(),
    workspaces: workspaces(),
    workspaceMembers: memberships(),
    projects,
    diagrams,
    favorites,
    comments: makeComments(),
    versions: makeVersions(),
    notifications: makeNotifications(),
    activity: makeActivity(),
  }

  for (const d of diagrams) {
    const project = projects.find((p) => p.id === d.projectId)
    if (project) {
      const summary = toDiagramSummary(d, project)
      favorites.add(`diagram:${summary.id}`)
      favorites.add(`project:${project.id}`)
    }
  }

  return state
}

export { toDiagramSummary, toDiagramDetail }

export function seedDebug(): { diagramById: Map<string, MockDiagram>; projectById: Map<string, MockProject> } {
  const state = initialMockState()
  return {
    diagramById: new Map(state.diagrams.map((d) => [d.id, d])),
    projectById: new Map(state.projects.map((p) => [p.id, p])),
  }
}
