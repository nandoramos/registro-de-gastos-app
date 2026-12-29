import { getAccess, getAuthRuntime } from "@/modules/auth/server";
import { associateRecurring, ensureRecurring } from "@/modules/recurring/service";
import { eq } from "drizzle-orm";
import { recurringExpense } from "@/db/schema";
export const runtime = "nodejs";
export async function GET(request: Request) {
  const access = await getAccess(request.headers);
  if (access.status !== "authorized") return Response.json({ error: "FORBIDDEN" }, { status: 403 });
  const db = getAuthRuntime().db;
  await ensureRecurring(db, access.userId);
  return Response.json(await db.select({ id: recurringExpense.id, name: recurringExpense.name, categoryId: recurringExpense.categoryId }).from(recurringExpense).where(eq(recurringExpense.userId, access.userId)));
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
