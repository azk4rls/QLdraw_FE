import { describe, expect, it } from "vitest"
import type { DatabaseSchema } from "@/lib/schema/types"
import { checkSchema, isKnownType, typesCompatible } from "@/lib/schema/validate"

function schema(overrides: Partial<DatabaseSchema> = {}): DatabaseSchema {
  return {
    version: 1,
    tables: [
      {
        id: "t1",
        name: "users",
        columns: [
          {
            id: "c1",
            tableId: "t1",
            name: "id",
            dataType: "uuid",
            nullable: false,
            primaryKey: true,
            unique: true,
            position: 0,
          },
        ],
        indexes: [],
        constraints: [],
      },
    ],
    relations: [],
    chapters: [],
    notes: [],
    metadata: { createdAt: "", updatedAt: "" },
    ...overrides,
  }
}

describe("checkSchema", () => {
  it("returns no issues for a healthy schema", () => {
    expect(checkSchema(schema())).toHaveLength(0)
  })

  it("flags a table with no primary key", () => {
    const s = schema()
    s.tables[0].columns[0].primaryKey = false
    const issues = checkSchema(s)
    expect(issues.some((i) => i.code === "TABLE_NO_PRIMARY_KEY")).toBe(true)
  })

  it("flags duplicate table names", () => {
    const s = schema()
    s.tables.push({
      id: "t2",
      name: "users",
      columns: [],
      indexes: [],
      constraints: [],
    })
    expect(checkSchema(s).some((i) => i.code === "DUPLICATE_TABLE_NAME")).toBe(true)
  })

  it("flags relations that target non-unique columns", () => {
    const s = schema()
    s.tables.push({
      id: "t2",
      name: "orders",
      columns: [
        {
          id: "c2",
          tableId: "t2",
          name: "user_id",
          dataType: "uuid",
          nullable: true,
          primaryKey: false,
          unique: false,
          position: 0,
        },
      ],
      indexes: [],
      constraints: [],
    })
    s.relations.push({
      id: "r1",
      fromTableId: "t1",
      fromColumnIds: ["c1"],
      toTableId: "t2",
      toColumnIds: ["c2"],
      cardinality: "1:N",
      identifying: false,
      optional: true,
    })
    expect(checkSchema(s).some((i) => i.code === "RELATION_NON_UNIQUE_TARGET")).toBe(true)
  })

  it("flags relations referencing deleted columns", () => {
    const s = schema()
    s.tables.push({
      id: "t2",
      name: "orders",
      columns: [],
      indexes: [],
      constraints: [],
    })
    s.relations.push({
      id: "r1",
      fromTableId: "t1",
      fromColumnIds: ["c1"],
      toTableId: "t2",
      toColumnIds: ["gone"],
      cardinality: "1:N",
      identifying: false,
      optional: true,
    })
    expect(checkSchema(s).some((i) => i.code === "RELATION_MISSING_COLUMN")).toBe(true)
  })

  it("detects relation cycles", () => {
    const s = schema()
    const t2 = {
      id: "t2",
      name: "orders",
      columns: [],
      indexes: [],
      constraints: [],
    }
    s.tables.push(t2)
    s.relations.push(
      {
        id: "r1",
        fromTableId: "t1",
        fromColumnIds: [],
        toTableId: "t2",
        toColumnIds: [],
        cardinality: "1:N",
        identifying: false,
        optional: true,
      },
      {
        id: "r2",
        fromTableId: "t2",
        fromColumnIds: [],
        toTableId: "t1",
        toColumnIds: [],
        cardinality: "1:N",
        identifying: false,
        optional: true,
      }
    )
    expect(checkSchema(s).some((i) => i.code === "RELATION_CYCLE")).toBe(true)
  })
})

describe("isKnownType", () => {
  it("recognizes canonical types including sized variants", () => {
    expect(isKnownType("uuid")).toBe(true)
    expect(isKnownType("varchar(255)")).toBe(true)
    expect(isKnownType("flubber")).toBe(false)
  })
})

describe("typesCompatible", () => {
  it("treats numeric and text families as compatible", () => {
    expect(typesCompatible("int", "bigint")).toBe(true)
    expect(typesCompatible("varchar(100)", "text")).toBe(true)
    expect(typesCompatible("uuid", "int")).toBe(false)
    expect(typesCompatible("timestamp", "timestamp")).toBe(true)
  })
})
