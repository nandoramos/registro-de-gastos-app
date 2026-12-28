import Link from "next/link";
import { requireAuthorizedPage } from "@/modules/auth/page";
import { getAuthRuntime } from "@/modules/auth/server";
import { monthlySummary } from "@/modules/summary/service";
import { montevideoMonth } from "@/modules/summary/home";
import { formatMoneyAmount } from "@/modules/money/format";

export const dynamic = "force-dynamic";

type Params = { month?: string; from?: string; to?: string; includeHouse?: string; includeExtras?: string };
const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/;
const validMonth = (value: string | undefined, fallback: string) =>
  value && monthPattern.test(value) && value >= "2000-01" && value <= "2100-12" ? value : fallback;
const moveMonth = (month: string, delta: number) => {
  const [year, index] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year!, index! - 1 + delta, 1));
  return date.toISOString().slice(0, 7);
};
const labelMonth = (month: string) => new Intl.DateTimeFormat("es-UY", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(month + "-01T12:00:00Z"));
const amount = (value: string) => Math.round(Number(value) * 100);
const money = (currency: string, cents: number) => formatMoneyAmount(currency, (cents / 100).toFixed(2));

export default async function StatisticsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const access = await requireAuthorizedPage();
  const params = await searchParams;
  const current = montevideoMonth(new Date());
  const month = validMonth(params.month, current);
  const from = validMonth(params.from, moveMonth(current, -5));
  const to = validMonth(params.to, current);
  const start = from <= to ? from : to;
  const end = from <= to ? to : from;
  // Limit the chart to 36 months to avoid unbounded database work.
  const months: string[] = [];
  for (let cursor = start; cursor <= end && months.length < 36; cursor = moveMonth(cursor, 1)) {
    if (cursor <= current) months.push(cursor);
  }
  const includeHouse = params.includeHouse === "true";
  const includeExtras = params.includeExtras === "true";
  const db = getAuthRuntime().db;
  const unique = [...new Set([month, ...months])];
  const summaries = await Promise.all(unique.map(async key => [key, await monthlySummary(db, access.userId, key, includeHouse, includeExtras)] as const));
  const byMonth = new Map(summaries);
  const selected = byMonth.get(month)!;
  const previous = moveMonth(month, -1);
  const link = (changes: Partial<Params>) => {
    const query = new URLSearchParams({ month, from: start, to: end, ...(includeHouse ? { includeHouse: "true" } : {}), ...(includeExtras ? { includeExtras: "true" } : {}), ...changes });
    return "/privado/estadisticas?" + query.toString();
  };
  const currencies = ["UYU", "USD"] as const;
  const categories = currencies.map(currency => ({
    currency,
    entries: selected.categories.filter(item => item.currency === currency).sort((a, b) => amount(b.amount) - amount(a.amount)),
  }));
  const maxByCurrency = Object.fromEntries(currencies.map(currency => [currency, Math.max(1, ...months.map(key => amount(byMonth.get(key)?.totals.find(item => item.currency === currency)?.amount ?? "0")))]));
  return <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
    <Link href="/privado" className="text-sm font-semibold text-sky-800 dark:text-sky-300">← Biyuya</Link>
    <h1 className="mt-6 text-3xl font-bold tracking-tight">Estadísticas</h1>
    <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">Tus gastos reales, mes a mes. Los importes en pesos y dólares se muestran por separado.</p>
    <form className="mt-5 flex flex-wrap items-center gap-3" action="/privado/estadisticas">
      <input type="hidden" name="month" value={month}/><input type="hidden" name="from" value={start}/><input type="hidden" name="to" value={end}/>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="includeHouse" value="true" defaultChecked={includeHouse}/> Incluir Casa Nueva</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="includeExtras" value="true" defaultChecked={includeExtras}/> Incluir Las extras</label>
      <button className="rounded-lg border px-3 py-2 text-sm">Aplicar</button>
    </form>
    <section className="mt-8 rounded-2xl border border-stone-200 p-5 dark:border-stone-700">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Resumen mensual</h2>
        <div className="flex items-center gap-2">
          <Link aria-label="Mes anterior" href={link({month: previous})} className="rounded-lg border px-3 py-2">‹</Link>
          <span className="min-w-28 text-center text-sm font-medium capitalize">{labelMonth(month)}</span>
          {month < current ? <Link aria-label="Mes siguiente" href={link({month: moveMonth(month, 1)})} className="rounded-lg border px-3 py-2">›</Link> : <span className="rounded-lg border px-3 py-2 opacity-30" aria-label="Mes actual">›</span>}
        </div>
      </div>
      {month === current && <p className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-400">● Mes en curso · importes parciales</p>}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {currencies.map(currency => {
          const total = amount(selected.totals.find(item => item.currency === currency)?.amount ?? "0");
          const days = month === current ? Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Montevideo", day: "numeric" }).format(new Date())) : new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate();
          return <div key={currency} className="rounded-xl bg-stone-100 p-4 dark:bg-stone-800">
            <p className="text-sm text-stone-600 dark:text-stone-400">Gastos {currency}</p>
            <p className="mt-1 text-2xl font-bold">{money(currency, total)}</p>
            <p className="mt-2 text-xs text-stone-600 dark:text-stone-400">Promedio diario: {money(currency, Math.round(total / days))}</p>
          </div>;
        })}
      </div>
      <h3 className="mt-7 text-lg font-semibold">Por categoría</h3>
      {categories.map(({currency, entries}) => {
        const total = entries.reduce((sum, entry) => sum + amount(entry.amount), 0);
        return <div key={currency} className="mt-4">
          <p className="mb-3 text-sm font-semibold">{currency}</p>
          {entries.length === 0 ? <p className="text-sm text-stone-500">Sin gastos en este mes.</p> : <div className="space-y-3">{entries.map((entry, index) => {
            const value = amount(entry.amount);
            const percentage = total ? value / total * 100 : 0;
            return <div key={index}>
              <div className="mb-1 flex justify-between gap-3 text-sm"><span>{entry.category}</span><span className="whitespace-nowrap">{money(currency, value)} · {Math.round(percentage)}%</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700"><div className="h-full rounded-full bg-sky-700 dark:bg-sky-400" style={{width: percentage + "%"}}/></div>
            </div>;
          })}</div>}
        </div>;
      })}
    </section>
    <section className="mt-6 rounded-2xl border border-stone-200 p-5 dark:border-stone-700">
      <h2 className="text-xl font-semibold">Evolución mensual</h2>
      <p className="mt-1 text-sm text-stone-500">Elegí el período para comparar tus gastos.</p>
      <form action="/privado/estadisticas" className="mt-4 flex flex-wrap items-end gap-3">
        <input type="hidden" name="month" value={month}/>{includeHouse && <input type="hidden" name="includeHouse" value="true"/>}{includeExtras && <input type="hidden" name="includeExtras" value="true"/>}
        <label className="flex flex-col gap-1 text-sm">Desde<input className="rounded-lg border bg-transparent p-2" type="month" name="from" defaultValue={start} max={current} required/></label>
        <label className="flex flex-col gap-1 text-sm">Hasta<input className="rounded-lg border bg-transparent p-2" type="month" name="to" defaultValue={end} max={current} required/></label>
        <button className="rounded-lg bg-sky-800 px-4 py-2.5 text-sm font-semibold text-white">Actualizar</button>
      </form>
      {months.length === 36 && end > months[months.length - 1]! && <p className="mt-2 text-xs text-amber-700">Se muestran como máximo 36 meses por consulta.</p>}
      {currencies.map(currency => <div key={currency} className="mt-7">
        <h3 className="text-sm font-semibold">Gastos {currency}</h3>
        {months.length === 0 ? <p className="mt-3 text-sm text-stone-500">No hay meses para mostrar.</p> : <div className="mt-4 overflow-x-auto pb-2">
          <div className="flex h-56 min-w-max items-end gap-2 border-b border-stone-300 pb-1 dark:border-stone-600">
            {months.map(key => {
              const cents = amount(byMonth.get(key)?.totals.find(item => item.currency === currency)?.amount ?? "0");
              const ongoing = key === current;
              return <Link key={key} href={link({month: key})} title={labelMonth(key) + ": " + money(currency, cents) + (ongoing ? " (en curso)" : "")} className="flex h-full w-14 flex-col items-center justify-end gap-1 text-center">
                <span className="text-[10px] tabular-nums">{Math.round(cents / 1000) / 1000}k</span>
                <span className={"w-9 rounded-t-md " + (ongoing ? "bg-amber-500" : "bg-sky-700 dark:bg-sky-400")} style={{height: Math.max(3, cents / maxByCurrency[currency] * 160) + "px"}}/>
                <span className="text-[11px] capitalize">{labelMonth(key).split(" ")[0].slice(0, 3)}</span>
                <span className="text-[10px] text-stone-500">{key.slice(2, 4)}</span>
              </Link>;
            })}
          </div>
        </div>}
      </div>)}
      <div className="mt-5 flex flex-wrap gap-4 text-xs text-stone-600 dark:text-stone-400">
        <span>🔵 Mes cerrado</span><span>🟠 Mes en curso (parcial)</span><span>Seleccioná una barra para abrir su resumen.</span>
      </div>
    </section>
  </main>;
}
