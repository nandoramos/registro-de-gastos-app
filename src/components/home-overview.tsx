import { NavigationLink as Link } from "@/components/navigation-link";
import type { CurrencyTotal } from "@/modules/summary/home";
import { formatMoneyAmount } from "@/modules/money/format";

export function HomeOverview({ greeting, month, expenses, pendingCount }: {
  greeting: string;
  month: string;
  expenses: CurrencyTotal[];
  pendingCount: number;
}) {
  const movementHref = `/privado/historial?month=${month}&type=expense&type=adjustment&spending=true`;
  return (
    <main className="app-page min-h-dvh px-5 py-8 sm:px-10 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <header className="pb-8">
          <p className="brand-kicker">Inicio</p>
          <h1 className="mt-4 text-3xl font-semibold sm:text-4xl">{greeting}</h1>
          <p className="mt-4 text-sm leading-7 text-muted">Este es tu resumen de gastos de este mes.</p>
        </header>
        <section className="mt-6" aria-labelledby="monthly-expenses-heading">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="monthly-expenses-heading" className="text-lg font-semibold">Gastos del mes</h2>
              <p className="mt-1 text-sm text-muted">Casa Nueva excluida</p>
            </div>
            <time dateTime={month} className="text-sm text-muted">{month}</time>
          </div>
          <ul className="home-money-grid mt-5">
            {expenses.map(({ currency, amount }) => (
              <li key={currency} className="home-money" data-currency={currency}>
                <p className="home-money-label">{currency === "UYU" ? "Pesos uruguayos" : "Dólares"} · {currency}</p>
                <p className="home-money-value">{formatMoneyAmount(currency, amount)}</p>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex justify-end">
            <Link loadingTitle="Movimientos" href={movementHref} className="brand-link py-2 text-sm">Ver movimientos que forman estos gastos</Link>
          </div>
        </section>
        <section className="home-pending" aria-labelledby="pending-heading">
          <div className="flex items-center gap-4">
            <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-mandarina text-lg font-semibold text-night">{pendingCount}</span>
            <div><h2 id="pending-heading" className="text-lg font-semibold">Pendientes de revisión</h2>
            <p className="mt-2 text-sm leading-6 text-muted">De todos los meses; no afectan saldos ni gastos.</p></div>
          </div>
          <Link href="/privado/pendientes" className="brand-action brand-secondary">Pendientes de revisión ({pendingCount})</Link>
        </section>
      </div>
    </main>
  );
}
