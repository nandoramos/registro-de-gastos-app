import { getAccess, getAuthRuntime } from "@/modules/auth/server";
import { associateRecurring, ensureRecurring } from "@/modules/recurring/service";
import { and, eq } from "drizzle-orm";
import { expenseCategory, recurringExpense } from "@/db/schema";
export const runtime = "nodejs";
export async function GET(request: Request) {
  const access = await getAccess(request.headers);
  if (access.status !== "authorized") return Response.json({ error: "FORBIDDEN" }, { status: 403 });
  const db = getAuthRuntime().db;
  await ensureRecurring(db, access.userId);
  return Response.json(await db.select({ id: recurringExpense.id, name: recurringExpense.name, categoryId: recurringExpense.categoryId, dueDay: recurringExpense.dueDay, active: recurringExpense.active }).from(recurringExpense).where(eq(recurringExpense.userId, access.userId)));
}

export async function POST(request: Request) {
  const access = await getAccess(request.headers);
  if (access.status !== "authorized") return Response.json({ error: "FORBIDDEN" }, { status: 403 });
  let input: unknown;
  try { input = await request.json(); } catch { return Response.json({ error: "INVALID_INPUT" }, { status: 400 }); }
  if (!input || typeof input !== "object" || !("expenseId" in input) || !("recurringId" in input) || typeof input.expenseId !== "string" || typeof input.recurringId !== "string") {
    return Response.json({ error: "INVALID_INPUT" }, { status: 422 });
  }
  const ok = await associateRecurring(getAuthRuntime().db, access.userId, input.expenseId, input.recurringId);
  return Response.json({ ok }, { status: ok ? 200 : 422 });
}

export async function PATCH(request: Request) {
  const access = await getAccess(request.headers);
  if (access.status !== "authorized") return Response.json({ error: "FORBIDDEN" }, { status: 403 });
  const input = await request.json().catch(() => null);
  if (!input || typeof input.id !== "string" || typeof input.name !== "string" || !input.name.trim() || input.name.length > 120 || !Number.isInteger(input.dueDay) || input.dueDay < 1 || input.dueDay > 31 || typeof input.active !== "boolean") return Response.json({ error: "INVALID_INPUT" }, { status: 422 });
  const db = getAuthRuntime().db;
  const [updated] = await db.update(recurringExpense).set({ name: input.name.trim(), dueDay: String(input.dueDay), active: input.active }).where(and(eq(recurringExpense.id, input.id), eq(recurringExpense.userId, access.userId))).returning();
  return Response.json(updated ?? { error: "NOT_FOUND" }, { status: updated ? 200 : 404 });
}
export async function PUT(request: Request) {
  const access = await getAccess(request.headers);
  if (access.status !== "authorized") return Response.json({ error: "FORBIDDEN" }, { status: 403 });
  const input = await request.json().catch(() => null);
  if (!input || typeof input.name !== "string" || !input.name.trim() || input.name.length > 120 || typeof input.categoryId !== "string" || !Number.isInteger(input.dueDay) || input.dueDay < 1 || input.dueDay > 31) return Response.json({ error: "INVALID_INPUT" }, { status: 422 });
  const db = getAuthRuntime().db;
  const [category] = await db.select({ id: expenseCategory.id }).from(expenseCategory).where(and(eq(expenseCategory.id, input.categoryId), eq(expenseCategory.userId, access.userId)));
  if (!category) return Response.json({ error: "CATEGORY_NOT_FOUND" }, { status: 422 });
  const [created] = await db.insert(recurringExpense).values({ id: crypto.randomUUID(), userId: access.userId, categoryId: category.id, name: input.name.trim(), dueDay: String(input.dueDay) }).returning();
  return Response.json(created, { status: 201 });
}
