import { and, eq, isNull } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "@/db/schema";
import { ensureInitialCategories } from "@/modules/categories/service";

type DB<T extends PgQueryResultHKT> = PgDatabase<T, typeof schema>;
export const recurringDefaults = [
  ["ANTEL - Internet", "antel_internet", 24],
  ["ANTEL - celular", "antel_mobile", 21],
  ["OSE Casa de campo", "ose_country_house", 15],
  ["Tarjeta Santander Dólares", "Tarjeta Santander Dólares", 21],
  ["Tarjeta Santander Pesos", "Tarjeta Santander Pesos", 21],
  ["UTE", "ute", 21],
  ["BPS Amanita", "amanita", 21],
  ["BSB contadora Amanita", "amanita", 21],
  ["Natura Mensualidad", "natura", 21],
  ["Alquiler casita de campo", "housing", 10],
] as const;

export function dueDate(month: string, day: number) {
  const [year, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(year, m, 0)).getUTCDate();
  return `${month}-${String(Math.min(day, last)).padStart(2, "0")}`;
}
export function nextMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
}
export function todayMontevideo(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Montevideo", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
export async function ensureRecurring<T extends PgQueryResultHKT>(db: DB<T>, userId: string) {
  await ensureInitialCategories(db, userId);
  const categories = await db.select().from(schema.expenseCategory).where(eq(schema.expenseCategory.userId, userId));
  const existing = await db.select().from(schema.recurringExpense).where(eq(schema.recurringExpense.userId, userId));
  for (const [name, key, day] of recurringDefaults) {
    if (existing.some(item => item.name === name)) continue;
    const category = categories.find(item => item.systemKey === key || item.name.toLowerCase() === key.toLowerCase());
    if (!category) continue;
    await db.insert(schema.recurringExpense).values({ id: crypto.randomUUID(), userId, categoryId: category.id, name, dueDay: String(day) }).onConflictDoNothing();
  }
}
export async function recurringOverview<T extends PgQueryResultHKT>(db: DB<T>, userId: string, now = new Date()) {
  await ensureRecurring(db, userId);
  const today = todayMontevideo(now);
  const current = today.slice(0, 7);
  const items = await db.select().from(schema.recurringExpense).where(and(eq(schema.recurringExpense.userId, userId), eq(schema.recurringExpense.active, true)));
  const payments = await db.select().from(schema.recurringPayment).where(eq(schema.recurringPayment.userId, userId));
  const rows = [];
  for (const item of items) {
    for (let month = "2027-01"; month <= current; month = nextMonth(month)) {
      const date = dueDate(month, Number(item.dueDay));
      const paid = payments.find(p => p.recurringId === item.id && p.dueMonth === month);
      if (month !== current && paid) continue;
      const days = Math.ceil((Date.parse(date + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / 86400000);
      const status = paid ? "paid" : days < 0 ? "overdue" : days <= 5 ? "soon" : "pending";
      rows.push({ id: item.id, name: item.name, categoryId: item.categoryId, dueMonth: month, dueDate: date, status, expenseId: paid?.expenseId ?? null });
    }
  }
  const rank: Record<string, number> = { overdue: 0, soon: 1, pending: 2, paid: 3 };
  return rows.sort((a, b) => rank[a.status] - rank[b.status] || a.dueDate.localeCompare(b.dueDate));
}
export async function associateRecurring<T extends PgQueryResultHKT>(db: DB<T>, userId: string, expenseId: string, selectedId?: string | null) {
  await ensureRecurring(db, userId);
  const [expense] = await db.select().from(schema.expense).where(and(eq(schema.expense.id, expenseId), eq(schema.expense.userId, userId), isNull(schema.expense.voidedAt)));
  if (!expense) return false;
  const existing = await db.select().from(schema.recurringPayment).where(and(eq(schema.recurringPayment.userId, userId), eq(schema.recurringPayment.expenseId, expenseId)));
  if (existing.length) return !selectedId || existing[0].recurringId === selectedId;
  const items = await db.select().from(schema.recurringExpense).where(and(eq(schema.recurringExpense.userId, userId), eq(schema.recurringExpense.categoryId, expense.categoryId), eq(schema.recurringExpense.active, true)));
  const candidate = selectedId ? items.find(x => x.id === selectedId) : items.length === 1 && !["amanita", "natura"].includes((await db.select({ systemKey: schema.expenseCategory.systemKey }).from(schema.expenseCategory).where(eq(schema.expenseCategory.id, expense.categoryId)))[0]?.systemKey ?? "") ? items[0] : undefined;
  if (!candidate) return false;
  const current = todayMontevideo().slice(0, 7);
  if (current < "2027-01") return false;
  const payments = await db.select().from(schema.recurringPayment).where(and(eq(schema.recurringPayment.userId, userId), eq(schema.recurringPayment.recurringId, candidate.id)));
  for (let month = "2027-01"; month <= current; month = nextMonth(month)) {
    if (payments.some(p => p.dueMonth === month)) continue;
    await db.insert(schema.recurringPayment).values({ id: crypto.randomUUID(), userId, recurringId: candidate.id, expenseId, dueMonth: month }).onConflictDoNothing();
    return true;
  }
  return false;
}
