import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "@/db/schema";
import { expensesCollectionResponse, expenseResourceResponse } from "@/modules/expenses/http";
import { listAccounts } from "@/modules/accounts/service";
import { monthlySummary } from "@/modules/summary/service";
import { listMovementHistory } from "@/modules/movements/history";

const database = new PGlite();
const db = drizzle(database, { schema });
const owner = async () => ({ status: "authorized" as const, userId: "discount-owner" });
const other = async () => ({ status: "authorized" as const, userId: "discount-other" });
const sample = { operationDate: "2026-10-10", operationTime: null, title: "Compra sintética", note: null, accountId: "discount-account", categoryId: "discount-category", currency: "UYU", amount: "1200", amountBeforeDiscount: "1220", discount: "-20" };
const request = (method: string, body?: unknown) => new Request("http://localhost/api/expenses", { method, ...(body ? { headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}) });

beforeAll(async () => {
  await migrate(db, { migrationsFolder: "drizzle" });
  await db.insert(schema.user).values([
    { id: "discount-owner", name: "Owner", email: "discount-owner@example.test" },
    { id: "discount-other", name: "Other", email: "discount-other@example.test" },
  ]);
  await db.insert(schema.financialAccount).values({ id: "discount-account", userId: "discount-owner", name: "Cuenta de prueba", currency: "UYU", kind: "bank", openingBalance: "10000.00", openingDate: "2026-01-01" });
  await db.insert(schema.expenseCategory).values({ id: "discount-category", userId: "discount-owner", name: "Alimentación" });
});
beforeEach(async () => { await db.delete(schema.expenseRevision); await db.delete(schema.expense); await db.delete(schema.sourceEvent); });
afterAll(async () => database.close());

it("registra el desglose y usa solo el importe final en saldo, historial y resumen", async () => {
  const response = await expensesCollectionResponse(request("POST", sample), db, owner);
  expect(response.status).toBe(201);
  const created = await response.json();
  expect(created).toMatchObject({ amount: "1200.00", amountBeforeDiscount: "1220.00", discount: "-20.00", source: { original: sample } });
  expect((await listAccounts(db, "discount-owner"))[0].balance).toBe("8800.00");
  expect((await monthlySummary(db, "discount-owner", "2026-10")).totals).toEqual([{ currency: "UYU", amount: "1200.00" }]);
  expect(await listMovementHistory(db, "discount-owner", { month: "2026-10" })).toEqual([expect.objectContaining({ amount: "1200.00", amountBeforeDiscount: "1220.00", discount: "-20.00" })]);
});

it("conserva las cargas simples y normaliza a descuento cero", async () => {
  const { amountBeforeDiscount, discount, ...simple } = sample;
  void amountBeforeDiscount; void discount;
  const response = await expensesCollectionResponse(request("POST", simple), db, owner);
  expect(response.status).toBe(201);
  expect(await response.json()).toMatchObject({ amount: "1200.00", amountBeforeDiscount: "1200.00", discount: "0.00", source: { original: simple } });
});

it.each([
  [{ ...sample, amount: undefined }],
  [{ ...sample, amountBeforeDiscount: undefined }],
  [{ ...sample, discount: undefined }],
])("calcula el faltante y valida el desglose también en el servidor: %j", async (input) => {
  const response = await expensesCollectionResponse(request("POST", input), db, owner);
  expect(response.status).toBe(201);
  expect(await response.json()).toMatchObject({ amount: "1200.00", amountBeforeDiscount: "1220.00", discount: "-20.00" });
});

it.each([
  [{ ...sample, amount: "1205" }, "INCONSISTENT_EXPENSE_AMOUNTS"],
  [{ ...sample, discount: "20" }, "INVALID_DISCOUNT"],
  [{ ...sample, amountBeforeDiscount: "0" }, "INVALID_AMOUNT_BEFORE_DISCOUNT"],
])("rechaza un desglose inválido sin escribir evidencia ni gasto: %j", async (input, error) => {
  const response = await expensesCollectionResponse(request("POST", input), db, owner);
  expect(response.status).toBe(422);
  expect(await response.json()).toEqual({ error });
  expect(await db.select().from(schema.sourceEvent)).toHaveLength(0);
  expect(await db.select().from(schema.expense)).toHaveLength(0);
});

it("edita los tres valores, conserva la evidencia y registra la corrección", async () => {
  const created = await (await expensesCollectionResponse(request("POST", sample), db, owner)).json();
  const corrected = { ...sample, amount: "1190", discount: "-30" };
  const response = await expenseResourceResponse(request("PATCH", corrected), created.id, db, owner);
  expect(response.status).toBe(200);
  const detail = await response.json();
  expect(detail).toMatchObject({ amount: "1190.00", amountBeforeDiscount: "1220.00", discount: "-30.00", source: created.source });
  expect(detail.history).toEqual([expect.objectContaining({ previous: expect.objectContaining({ amount: "1200.00", discount: "-20.00" }), current: expect.objectContaining({ amount: "1190.00", discount: "-30.00" }) })]);
  const invalid = await expenseResourceResponse(request("PATCH", { ...corrected, amount: "1205" }), created.id, db, owner);
  expect(invalid.status).toBe(422);
  const unchanged = await (await expenseResourceResponse(request("GET"), created.id, db, owner)).json();
  expect(unchanged).toEqual(detail);
});

it("no permite consultar o editar el desglose de otro usuario", async () => {
  const created = await (await expensesCollectionResponse(request("POST", sample), db, owner)).json();
  for (const method of ["GET", "PATCH"]) {
    const response = await expenseResourceResponse(request(method, method === "PATCH" ? sample : undefined), created.id, db, other);
    expect(response.status).toBe(404);
  }
  const anonymous = await expensesCollectionResponse(request("POST", sample), db, async () => ({ status: "unauthenticated" as const }));
  expect(anonymous.status).toBe(401);
});
