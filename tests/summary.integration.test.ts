import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "@/db/schema";
import { monthlySummary } from "@/modules/summary/service";
import { listMovementHistory, summarizeMovementHistory } from "@/modules/movements/history";

const database = new PGlite(); const db = drizzle(database, { schema });
beforeAll(async () => { await migrate(db, { migrationsFolder: "drizzle" }); await db.insert(schema.user).values({ id: "summary-owner", name: "Owner", email: "summary@example.test" }); await db.insert(schema.financialAccount).values({ id: "summary-account", userId: "summary-owner", name: "Cuenta", kind: "bank", currency: "UYU" }); await db.insert(schema.expenseCategory).values([{ id: "food", userId: "summary-owner", name: "Alimentación" }, { id: "house", userId: "summary-owner", name: "Casa Nueva", systemKey: "house_construction" }]); });
beforeEach(async () => { await db.delete(schema.manualAdjustment); await db.delete(schema.income); await db.delete(schema.expense); await db.delete(schema.sourceEvent); }); afterAll(async () => database.close());
async function expense(id: string, amount: string, categoryId = "food", date = "2026-10-10", currency: "UYU" | "USD" = "UYU") { const event = `event-${id}`; await db.insert(schema.sourceEvent).values({ id: event, userId: "summary-owner", sourceType: "manual", originalPayload: {} }); await db.insert(schema.expense).values({ id, userId: "summary-owner", sourceEventId: event, accountId: "summary-account", categoryId, operationDate: date, title: id, amount, currency }); }
async function income(id: string, amount: string, date = "2026-10-12", currency: "UYU" | "USD" = "UYU") { const event = `event-${id}`; await db.insert(schema.sourceEvent).values({ id: event, userId: "summary-owner", sourceType: "manual", originalPayload: {} }); await db.insert(schema.income).values({ id, userId: "summary-owner", sourceEventId: event, accountId: "summary-account", operationDate: date, title: id, amount, currency }); }

const monthBoundaries = [
  { month: "2026-11", previous: "2026-10-31", last: "2026-11-30", next: "2026-12-01" },
  { month: "2026-02", previous: "2026-01-31", last: "2026-02-28", next: "2026-03-01" },
  { month: "2028-02", previous: "2028-01-31", last: "2028-02-29", next: "2028-03-01" },
  { month: "2026-12", previous: "2026-11-30", last: "2026-12-31", next: "2027-01-01" },
];

async function seedMonthBoundaries(month: string, previous: string, last: string, next: string) {
  for (const [label, date] of Object.entries({ previous, first: `${month}-01`, last, next })) {
    await expense(`expense-${label}`, "10.00", "food", date);
    await income(`income-${label}`, "20.00", date);
    const eventId = `adjustment-event-${label}`;
    await db.insert(schema.sourceEvent).values({ id: eventId, userId: "summary-owner", sourceType: "manual", originalPayload: {} });
    await db.insert(schema.manualAdjustment).values({
      id: `adjustment-${label}`, userId: "summary-owner", sourceEventId: eventId,
      accountId: "summary-account", categoryId: "food", operationDate: date,
      direction: "decrease", amount: "5.00",
    });
  }
}

it.each(monthBoundaries)("resume $month incluyendo sus extremos y excluyendo meses vecinos", async ({ month, previous, last, next }) => {
  await seedMonthBoundaries(month, previous, last, next);
  expect(await monthlySummary(db, "summary-owner", month)).toEqual({
    totals: [{ currency: "UYU", amount: "30.00" }],
    incomeTotals: [{ currency: "UYU", amount: "40.00" }],
    categories: [{ currency: "UYU", category: "Alimentación", amount: "30.00" }],
  });
});

it.each(monthBoundaries)("consulta el historial de $month con fechas válidas y sin incluir meses vecinos", async ({ month, previous, last, next }) => {
  await seedMonthBoundaries(month, previous, last, next);
  const rows = await listMovementHistory(db, "summary-owner", { month });
  expect(rows.map(({ id }) => id).sort()).toEqual([
    "adjustment-first", "adjustment-last", "expense-first", "expense-last", "income-first", "income-last",
  ]);
});
it("separa monedas, excluye Casa Nueva y anulados, y puede incluir Casa Nueva", async () => { await expense("one", "10.10"); await expense("two", "2.25"); await expense("house", "99.00", "house"); await expense("other-month", "30.00", "food", "2026-09-30"); const hidden = await monthlySummary(db, "summary-owner", "2026-10"); expect(hidden.totals).toEqual([{ currency: "UYU", amount: "12.35" }]); expect(hidden.categories).toEqual([{ currency: "UYU", category: "Alimentación", amount: "12.35" }]); expect((await monthlySummary(db, "summary-owner", "2026-10", true)).totals).toEqual([{ currency: "UYU", amount: "111.35" }]); });
it("filtra el historial por mes y conserva Casa Nueva solo al incluirla, también en actividad de cuenta", async () => { await expense("regular", "1.00"); await expense("house", "2.00", "house"); await expense("old", "3.00", "food", "2026-09-30"); expect((await listMovementHistory(db, "summary-owner", { month: "2026-10" })).map((item) => item.id)).toEqual(["regular"]); expect((await listMovementHistory(db, "summary-owner", { month: "2026-10", includeHouse: true, accountIds: ["summary-account"] })).map((item) => item.id).sort()).toEqual(["house", "regular"]); });
it("incluye en cada gasto fecha y hora, importe, moneda, cuenta y categoría", async () => { await expense("table-row", "123.45"); const [row] = await listMovementHistory(db, "summary-owner", { month: "2026-10" }); expect(row).toEqual(expect.objectContaining({ id: "table-row", type: "expense", date: "2026-10-10", operationTime: null, title: "table-row", amount: "123.45", currency: "UYU", accountId: "summary-account", account: "Cuenta", categoryId: "food", category: "Alimentación", voidedAt: null })); });
it("combina rango de fechas, búsqueda, moneda y selección de varias categorías", async () => { await expense("regular-match", "5.00", "food", "2026-10-10"); await expense("house-match", "7.00", "house", "2026-10-12"); await expense("other-date", "9.00", "food", "2026-11-01"); await db.update(schema.expense).set({ title: "Casa Nueva materiales", note: "Pintura sintética" }).where((await import("drizzle-orm")).eq(schema.expense.id, "house-match")); const rows = await listMovementHistory(db, "summary-owner", { startDate: "2026-10-01", endDate: "2026-10-31", categoryIds: ["food", "house"], currencies: ["UYU"], search: "casa", status: "active" }); expect(rows.map((row) => row.id)).toEqual(["house-match"]); });
it("resume gastos e ingresos por moneda sin sumar transferencias ni anulados", async () => { const expenseRow = { id: "e", type: "expense", amount: "10.20", currency: "UYU", voidedAt: null }; const incomeRow = { id: "i", type: "income", amount: "5.25", currency: "USD", voidedAt: null }; const transferRow = { id: "t", type: "transfer", voidedAt: null }; const voidedExpense = { id: "v", type: "expense", amount: "99.00", currency: "UYU", voidedAt: new Date() }; expect(summarizeMovementHistory([expenseRow, incomeRow, transferRow, voidedExpense] as never)).toEqual({ expenses: [{ currency: "UYU", amount: "10.20" }], income: [{ currency: "USD", amount: "5.25" }] }); });
it("excluye anulados aun cuando se consultan y aísla el resumen por usuario", async () => { await expense("active", "5.00"); await expense("voided", "7.00"); await db.update(schema.expense).set({ voidedAt: new Date() }).where((await import("drizzle-orm")).eq(schema.expense.id, "voided")); expect((await monthlySummary(db, "summary-owner", "2026-10")).totals).toEqual([{ currency: "UYU", amount: "5.00" }]); expect((await listMovementHistory(db, "summary-owner", { month: "2026-10", includeVoided: true })).map((item) => item.id).sort()).toEqual(["active", "voided"]); expect(await monthlySummary(db, "someone-else", "2026-10")).toEqual({ totals: [], incomeTotals: [], categories: [] }); });

it("suma ingresos por separado y los incluye en el historial sin sumarlos a gastos", async () => {
  await expense("expense", "30.00");
  await income("salary-uyu", "100.25");
  await income("salary-usd", "20.00", "2026-10-13", "USD");
  await income("voided-income", "99.00");
  await db.update(schema.income).set({ voidedAt: new Date() }).where((await import("drizzle-orm")).eq(schema.income.id, "voided-income"));
  const summary = await monthlySummary(db, "summary-owner", "2026-10");
  expect(summary.totals).toEqual([{ currency: "UYU", amount: "30.00" }]);
  expect(summary.incomeTotals).toEqual([{ currency: "UYU", amount: "100.25" }, { currency: "USD", amount: "20.00" }]);
  expect((await listMovementHistory(db, "summary-owner", { month: "2026-10", type: "income" })).map((item) => item.id).sort()).toEqual(["salary-usd", "salary-uyu"]);
});

it("identifica Casa Nueva por su clave estable aunque esté renombrada y archivada, sin resolver su ID antes", async () => {
  const { eq } = await import("drizzle-orm");
  await expense("regular-for-house", "5.00");
  await expense("house-only", "7.00", "house");
  await income("income-for-house", "10.00");
  await db.update(schema.expenseCategory).set({ name: "Obra renombrada", archivedAt: new Date() }).where(eq(schema.expenseCategory.id, "house"));
  try {
    expect((await listMovementHistory(db, "summary-owner", { month: "2026-10", houseOnly: true, includeHouse: true })).map(item => item.id)).toEqual(["house-only"]);
    expect(await listMovementHistory(db, "someone-else", { month: "2026-10", houseOnly: true, includeHouse: true })).toEqual([]);
    expect(await listMovementHistory(db, "summary-owner", { month: "2026-10", houseOnly: true, includeHouse: true, categoryIds: ["food"] })).toEqual([]);
  } finally {
    await db.update(schema.expenseCategory).set({ name: "Casa Nueva", archivedAt: null }).where(eq(schema.expenseCategory.id, "house"));
  }
});
