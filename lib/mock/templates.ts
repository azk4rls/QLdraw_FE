import type {
  DatabaseSchema,
  Table,
  Column,
  Relation,
  Note,
  Chapter,
  ID,
} from "@/lib/schema/types"

export interface TemplateCase {
  slug: string
  name: string
  description: string
  icon?: string
  category: string
  schema: DatabaseSchema
}

let tid = 0
let cid = 0

function newT(): ID {
  tid += 1
  return `tpl_t${tid}`
}
function newC(): ID {
  cid += 1
  return `tpl_c${cid}`
}

type ColSpec = [string, string] | [string, string, Partial<Column>]

function column(tableId: ID, spec: ColSpec): Column {
  const [name, dataType, opts = {}] = spec
  return {
    id: newC(),
    tableId,
    name,
    dataType,
    nullable: opts.nullable ?? !(opts.primaryKey || opts.unique),
    primaryKey: opts.primaryKey ?? false,
    unique: opts.unique ?? false,
    default: opts.default,
    autoIncrement: opts.autoIncrement,
    comment: opts.comment,
    position: 0,
  }
}

function table(name: string, specs: ColSpec[], opts: Partial<Table> = {}): Table {
  const t: Table = {
    id: newT(),
    name,
    schema: opts.schema,
    description: opts.description,
    columns: [],
    indexes: opts.indexes ?? [],
    constraints: opts.constraints ?? [],
  }
  t.columns = specs.map((s) => column(t.id, s))
  t.columns.forEach((c, i) => (c.position = i))
  return t
}

function relation(
  from: Table,
  fromCol: string,
  to: Table,
  toCol: string,
  opts: Partial<Relation> = {}
): Relation {
  const fromColumn = from.columns.find((c) => c.name === fromCol)
  const toColumn = to.columns.find((c) => c.name === toCol)
  return {
    id: `tpl_r${Math.random().toString(36).slice(2, 8)}`,
    fromTableId: from.id,
    fromColumnIds: fromColumn ? [fromColumn.id] : [],
    toTableId: to.id,
    toColumnIds: toColumn ? [toColumn.id] : [],
    cardinality: opts.cardinality ?? "1:N",
    identifying: opts.identifying ?? false,
    optional: opts.optional ?? true,
    onDelete: opts.onDelete ?? "no-action",
    label: opts.label,
  }
}

function note(text: string): Note {
  return {
    id: `tpl_n${Math.random().toString(36).slice(2, 8)}`,
    text,
    position: { x: 0, y: 0 },
    width: 220,
    height: 110,
  }
}

function chapter(title: string, memberIds: ID[]): Chapter {
  return {
    id: `tpl_ch${Math.random().toString(36).slice(2, 8)}`,
    title,
    order: 0,
    memberIds,
  }
}

function build(
  name: string,
  description: string,
  icon: string,
  category: string,
  tables: Table[],
  relations: Relation[],
  notes: Note[] = [],
  chapters: Chapter[] = []
): TemplateCase {
  const now = new Date().toISOString()
  return {
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    name,
    description,
    icon,
    category,
    schema: {
      version: 1,
      dialect: "postgresql",
      tables,
      relations,
      chapters,
      notes,
      metadata: { createdAt: now, updatedAt: now },
    },
  }
}

const ecommerce = (() => {
  const users = table("users", [
    ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
    ["email", "varchar(255)", { unique: true, nullable: false }],
    ["name", "varchar(120)", { nullable: false }],
    ["created_at", "timestamptz", { default: "now()", nullable: false }],
  ])
  const products = table("products", [
    ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
    ["name", "varchar(200)", { nullable: false }],
    ["price", "numeric(10,2)", { nullable: false }],
    ["stock", "int", { default: "0", nullable: false }],
    ["is_active", "boolean", { default: "true" }],
  ])
  const orders = table("orders", [
    ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
    ["user_id", "uuid", { nullable: false }],
    ["status", "text", { default: "'pending'" }],
    ["placed_at", "timestamptz", { default: "now()", nullable: false }],
  ])
  const order_items = table("order_items", [
    ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
    ["order_id", "uuid", { nullable: false }],
    ["product_id", "uuid", { nullable: false }],
    ["quantity", "int", { default: "1", nullable: false }],
    ["unit_price", "numeric(10,2)", { nullable: false }],
  ])
  const payments = table("payments", [
    ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
    ["order_id", "uuid", { nullable: false }],
    ["amount", "numeric(10,2)", { nullable: false }],
    ["method", "text"],
    ["paid_at", "timestamptz"],
  ])
  const rels: Relation[] = [
    relation(orders, "user_id", users, "id"),
    relation(order_items, "order_id", orders, "id", { onDelete: "cascade" }),
    relation(order_items, "product_id", products, "id"),
    relation(payments, "order_id", orders, "id"),
  ]
  return { tables: [users, products, orders, order_items, payments], rels }
})()

export const TEMPLATE_CASES: TemplateCase[] = [
  build(
    "E-commerce",
    "Users, products, orders and the rows that connect them. A classic first schema.",
    "ShoppingCart",
    "Storefront",
    ecommerce.tables,
    ecommerce.rels,
    [note("Start here: users are the root of the storefront. Orders hang off users, and order items hang off orders.")],
    [chapter("Core", [])]
  ),
  build(
    "Library",
    "Books, authors and loans. Exercises many-to-many relationships.",
    "BookOpen",
    "Education",
    (() => {
      const books = table("books", [
        ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
        ["title", "varchar(255)", { nullable: false }],
        ["isbn", "varchar(20)", { unique: true }],
        ["published_year", "int"],
      ])
      const authors = table("authors", [
        ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
        ["name", "varchar(200)", { nullable: false }],
      ])
      const book_authors = table("book_authors", [
        ["book_id", "uuid", { primaryKey: true, nullable: false }],
        ["author_id", "uuid", { primaryKey: true, nullable: false }],
      ])
      const members = table("members", [
        ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
        ["name", "varchar(200)", { nullable: false }],
        ["email", "varchar(255)", { unique: true, nullable: false }],
      ])
      const loans = table("loans", [
        ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
        ["book_id", "uuid", { nullable: false }],
        ["member_id", "uuid", { nullable: false }],
        ["borrowed_at", "date", { default: "CURRENT_DATE", nullable: false }],
        ["due_at", "date", { nullable: false }],
        ["returned_at", "date"],
      ])
      return [books, authors, book_authors, members, loans]
    })(),
    [],
    [note("book_authors is an explicit join table — the clearest way to model many-to-many.")],
    []
  ),
  build(
    "School",
    "Students, teachers, classes and enrollments. A directed-graph schema.",
    "GraduationCap",
    "Education",
    (() => {
      const students = table("students", [
        ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
        ["first_name", "varchar(100)", { nullable: false }],
        ["last_name", "varchar(100)", { nullable: false }],
        ["email", "varchar(255)", { unique: true, nullable: false }],
      ])
      const teachers = table("teachers", [
        ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
        ["first_name", "varchar(100)", { nullable: false }],
        ["last_name", "varchar(100)", { nullable: false }],
        ["email", "varchar(255)", { unique: true, nullable: false }],
      ])
      const classes = table("classes", [
        ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
        ["subject", "varchar(120)", { nullable: false }],
        ["teacher_id", "uuid", { nullable: false }],
        ["term", "text"],
      ])
      const enrollments = table("enrollments", [
        ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
        ["student_id", "uuid", { nullable: false }],
        ["class_id", "uuid", { nullable: false }],
        ["grade", "numeric(3,2)"],
        ["enrolled_at", "date", { default: "CURRENT_DATE", nullable: false }],
      ])
      const assignments = table("assignments", [
        ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
        ["class_id", "uuid", { nullable: false }],
        ["title", "varchar(200)", { nullable: false }],
        ["due_at", "date"],
      ])
      return [students, teachers, classes, enrollments, assignments]
    })(),
    [],
    [],
    []
  ),
  build(
    "Social",
    "Profiles, posts, comments and follows. Self-referential foreign keys.",
    "MessageCircle",
    "Community",
    (() => {
      const users = table("users", [
        ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
        ["username", "varchar(40)", { unique: true, nullable: false }],
        ["display_name", "varchar(120)"],
        ["avatar_url", "text"],
      ])
      const posts = table("posts", [
        ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
        ["author_id", "uuid", { nullable: false }],
        ["body", "text", { nullable: false }],
        ["created_at", "timestamptz", { default: "now()", nullable: false }],
      ])
      const comments = table("comments", [
        ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
        ["post_id", "uuid", { nullable: false }],
        ["author_id", "uuid", { nullable: false }],
        ["parent_id", "uuid"],
        ["body", "text", { nullable: false }],
        ["created_at", "timestamptz", { default: "now()", nullable: false }],
      ])
      const follows = table("follows", [
        ["follower_id", "uuid", { primaryKey: true, nullable: false }],
        ["followee_id", "uuid", { primaryKey: true, nullable: false }],
        ["created_at", "timestamptz", { default: "now()", nullable: false }],
      ])
      return [users, posts, comments, follows]
    })(),
    [],
    [note("comments.parent_id points at comments.id — a self-referential relation.")],
    []
  ),
  build(
    "Inventory",
    "Warehouses, products and stock movements. Timestamps do the talking.",
    "Boxes",
    "Operations",
    (() => {
      const warehouses = table("warehouses", [
        ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
        ["name", "varchar(150)", { nullable: false }],
        ["location", "varchar(200)"],
      ])
      const products = table("products", [
        ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
        ["sku", "varchar(40)", { unique: true, nullable: false }],
        ["name", "varchar(200)", { nullable: false }],
        ["weight_kg", "numeric(8,3)"],
      ])
      const stock_moves = table("stock_moves", [
        ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
        ["warehouse_id", "uuid", { nullable: false }],
        ["product_id", "uuid", { nullable: false }],
        ["quantity", "int", { nullable: false }],
        ["direction", "text", { default: "'in'" }],
        ["moved_at", "timestamptz", { default: "now()", nullable: false }],
      ])
      return [warehouses, products, stock_moves]
    })(),
    [],
    [],
    []
  ),
  build(
    "Game Backend",
    "Players, matches and leaderboards. Composite primary keys in action.",
    "Gamepad2",
    "Gaming",
    (() => {
      const players = table("players", [
        ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
        ["handle", "varchar(40)", { unique: true, nullable: false }],
        ["level", "int", { default: "1", nullable: false }],
      ])
      const matches = table("matches", [
        ["id", "uuid", { primaryKey: true, default: "gen_random_uuid()" }],
        ["game_mode", "text"],
        ["started_at", "timestamptz", { default: "now()", nullable: false }],
        ["ended_at", "timestamptz"],
      ])
      const match_players = table("match_players", [
        ["match_id", "uuid", { primaryKey: true, nullable: false }],
        ["player_id", "uuid", { primaryKey: true, nullable: false }],
        ["score", "int", { default: "0", nullable: false }],
        ["result", "text"],
      ])
      return [players, matches, match_players]
    })(),
    [],
    [note("match_players uses a composite primary key: (match_id, player_id).")],
    []
  ),
]

export function getTemplate(slug: string): TemplateCase | undefined {
  return TEMPLATE_CASES.find((t) => t.slug === slug)
}

export function cloneTemplateSchema(template: TemplateCase): DatabaseSchema {
  const tableIdMap = new Map<string, string>()
  const columnIdMap = new Map<string, string>()
  const remap = (id: string, prefix: string) => {
    if (!id) return id
    let out = columnIdMap.get(id)
    if (!out) {
      out = `g_${prefix}_${Math.random().toString(36).slice(2, 10)}`
      columnIdMap.set(id, out)
    }
    return out
  }
  const tables = template.schema.tables.map((t) => {
    const newTableId = `g_t_${Math.random().toString(36).slice(2, 10)}`
    tableIdMap.set(t.id, newTableId)
    const cols = t.columns.map((c) => ({
      ...c,
      id: remap(c.id, "c"),
      tableId: newTableId,
    }))
    return {
      ...t,
      id: newTableId,
      columns: cols,
      indexes: t.indexes.map((i) => ({
        ...i,
        id: `g_i_${Math.random().toString(36).slice(2, 10)}`,
        tableId: newTableId,
        columnIds: i.columnIds.map((cid) => columnIdMap.get(cid) ?? cid),
      })),
      constraints: t.constraints.map((cc) => ({
        ...cc,
        id: `g_cc_${Math.random().toString(36).slice(2, 10)}`,
        tableId: newTableId,
      })),
    }
  })
  const relations = template.schema.relations.map((r) => ({
    ...r,
    id: `g_r_${Math.random().toString(36).slice(2, 10)}`,
    fromTableId: tableIdMap.get(r.fromTableId) ?? r.fromTableId,
    toTableId: tableIdMap.get(r.toTableId) ?? r.toTableId,
    fromColumnIds: r.fromColumnIds.map((cid) => columnIdMap.get(cid) ?? cid),
    toColumnIds: r.toColumnIds.map((cid) => columnIdMap.get(cid) ?? cid),
  }))
  const notes = template.schema.notes.map((n) => ({
    ...n,
    id: `g_n_${Math.random().toString(36).slice(2, 10)}`,
    chapterId: undefined,
  }))
  const chapters = template.schema.chapters.map((ch) => ({
    ...ch,
    id: `g_ch_${Math.random().toString(36).slice(2, 10)}`,
    memberIds: ch.memberIds.map((mid) => tableIdMap.get(mid) ?? mid),
  }))
  return {
    ...template.schema,
    tables,
    relations,
    notes,
    chapters,
    metadata: {
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  }
}
