import { describe, expect, it } from "vitest"
import { parseCreateTables, exportSchema } from "@/lib/schema/sql"
import type { DatabaseSchema } from "@/lib/schema/types"

const SAMPLE = `
CREATE TABLE customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email varchar(255) NOT NULL UNIQUE,
  name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  total numeric(10,2) NOT NULL DEFAULT 0,
  status text NOT NULL,
  CHECK (status IN ('pending', 'paid'))
);
`

describe("parseCreateTables", () => {
  it("parses two tables with columns", () => {
    const { schema, warnings } = parseCreateTables(SAMPLE, "postgresql")
    expect(warnings).toHaveLength(0)
    expect(schema.tables.map((t) => t.name)).toEqual(["customers", "orders"])
    const customers = schema.tables[0]
    expect(customers.columns.map((c) => c.name)).toEqual(["id", "email", "name", "created_at"])
    expect(customers.columns[0].primaryKey).toBe(true)
    expect(customers.columns[1].unique).toBe(true)
    expect(customers.columns[2].nullable).toBe(false)
  })

  it("turns foreign keys into relations", () => {
    const { schema } = parseCreateTables(SAMPLE, "postgresql")
    expect(schema.relations).toHaveLength(1)
    const r = schema.relations[0]
    expect(schema.tables.find((t) => t.id === r.fromTableId)!.name).toBe("orders")
    expect(schema.tables.find((t) => t.id === r.toTableId)!.name).toBe("customers")
    expect(r.onDelete).toBe("cascade")
  })

  it("records table-level checks as constraints", () => {
    const { schema } = parseCreateTables(SAMPLE, "postgresql")
    const orders = schema.tables[1]
    expect(orders.constraints.length).toBeGreaterThan(0)
    expect(orders.constraints[0].expression.toLowerCase()).toContain("in")
  })

  it("throws when there are no CREATE TABLE statements", () => {
    expect(() => parseCreateTables("SELECT 1;", "postgresql")).toThrow()
  })
})

describe("exportSchema", () => {
  it("emits CREATE TABLE statements", () => {
    const { schema } = parseCreateTables(SAMPLE, "postgresql")
    const sql = exportSchema(schema, "postgresql")
    expect(sql).toContain('CREATE TABLE "customers"')
    expect(sql).toContain('CREATE TABLE "orders"')
  })

  it("round-trips table and column names", () => {
    const { schema } = parseCreateTables(SAMPLE, "postgresql")
    const re = parseCreateTables(exportSchema(schema, "postgresql"), "postgresql")
    expect(re.schema.tables.map((t) => t.name)).toEqual(["customers", "orders"])
    expect(re.schema.tables[0].columns.map((c) => c.name)).toEqual(
      schema.tables[0].columns.map((c) => c.name)
    )
  })

  it("exports an empty schema without failing", () => {
    const empty: DatabaseSchema = {
      version: 1,
      tables: [],
      relations: [],
      chapters: [],
      notes: [],
      metadata: { createdAt: "", updatedAt: "" },
    }
    expect(exportSchema(empty, "postgresql")).toContain("-- QLdraw schema")
  })
})
