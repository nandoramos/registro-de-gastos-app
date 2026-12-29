import { getAccess, getAuthRuntime } from "@/modules/auth/server";
import { ensureRecurring } from "@/modules/recurring/service";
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
