import Link from "next/link";
import { and, desc, eq, isNull } from "drizzle-orm";
import { requireAuthorizedPage } from "@/modules/auth/page";
import { getAuthRuntime } from "@/modules/auth/server";
import * as schema from "@/db/schema";
import { formatMoneyAmount } from "@/modules/money/format";

export const dynamic = "force-dynamic";

export default async function ExtrasPage() {
  const access = await requireAuthorizedPage();
  const db = getAuthRuntime().db;
  const categories = await db.select({ id: schema.expenseCategory.id, name: schema.expenseCategory.name })
    .from(schema.expenseCategory)
    .where(and(eq(schema.expenseCategory.userId, access.userId), eq(schema.expenseCategory.isExtra, true)));
  const expenses = await db.select({
    id: schema.expense.id, categoryId: schema.expense.categoryId, amount: schema.expense.amount,
    currency: schema.expense.currency, operationDate: schema.expense.operationDate,
  }).from(schema.expense).innerJoin(schema.expenseCategory, eq(schema.expense.categoryId, schema.expenseCategory.id))
    .where(and(eq(schema.expense.userId, access.userId), eq(schema.expenseCategory.isExtra, true), isNull(schema.expense.voidedAt)))
    .orderBy(desc(schema.expense.operationDate));
  return <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
    <Link href="/privado" className="text-sm font-semibold text-sky-800 dark:text-sky-300">← Biyuya</Link>
    <h1 className="mt-6 text-3xl font-bold">Las extras</h1>
    <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">Gastos ocasionales y anuales, separados de tu mensualidad. Al cambiar una categoría, su historial se reclasifica automáticamente.</p>
    <Link href="/privado/categorias" className="mt-4 inline-block text-sm font-semibold text-sky-800 dark:text-sky-300">Configurar categorías →</Link>
    {categories.length === 0 && <p className="mt-8 rounded-xl border p-5">Todavía no hay categorías extra. Podés marcarlas desde Configurar categorías.</p>}
    <div className="mt-7 grid gap-5">
      {categories.map(category => {
        const movements = expenses.filter(expense => expense.categoryId === category.id);
        const currencies = ["UYU", "USD"] as const;
        return <section key={category.id} className="rounded-2xl border border-stone-200 p-5 dark:border-stone-700">
          <h2 className="text-xl font-semibold">{category.name}</h2>
          <p className="mt-1 text-xs text-stone-500">{movements.length} movimientos</p>
          <div className="mt-3 flex flex-wrap gap-4">{currencies.map(currency => {
            const cents = movements.filter(item => item.currency === currency).reduce((sum, item) => sum + Math.round(Number(item.amount) * 100), 0);
            return <p key={currency} className="font-semibold">{formatMoneyAmount(currency, (cents / 100).toFixed(2))}</p>;
          })}</div>
          <div className="mt-4 divide-y divide-stone-200 dark:divide-stone-700">
            {movements.map(item => <Link href={`/privado/gastos/${item.id}`} key={item.id} className="flex justify-between gap-4 py-3 text-sm hover:underline"><span>{item.operationDate}</span><span className="font-medium">{formatMoneyAmount(item.currency, item.amount)}</span></Link>)}
            {movements.length === 0 && <p className="py-3 text-sm text-stone-500">Sin movimientos.</p>}
          </div>
        </section>;
      })}
    </div>
  </main>;
}
