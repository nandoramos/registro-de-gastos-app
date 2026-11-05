"use client";

import { useId } from "react";
import type { AccountView } from "@/modules/accounts/domain";
import { preferredAccountId } from "@/modules/accounts/defaults";
import { formatMoneyAmount } from "@/modules/money/format";

export function ExpenseAccountBalances({ accounts, selectedAccountId }: {
  accounts: AccountView[];
  selectedAccountId: string;
}) {
  const headingId = useId();
  const accountIds = new Set([
    preferredAccountId(accounts, "Itaú pesos", "UYU"),
    preferredAccountId(accounts, "Billetera", "UYU"),
    selectedAccountId,
  ]);
  const visibleAccounts = [...accountIds].flatMap(id => {
    const account = accounts.find(account => account.id === id && account.archivedAt == null);
    return account ? [account] : [];
  });

  return (
    <section aria-labelledby={headingId} className="min-w-0 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <h2 id={headingId} className="font-semibold">Saldos de las cuentas</h2>
      <p className="mt-2 text-sm leading-6 text-stone-600">Según los movimientos registrados.</p>
      {visibleAccounts.length > 0 ? (
        <ul className="mt-4 grid gap-3">
          {visibleAccounts.map(account => (
            <li key={account.id} className={`min-w-0 rounded-xl border p-4 ${account.id === selectedAccountId ? "border-emerald-200 bg-emerald-50" : "border-stone-200 bg-stone-50"}`}>
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 break-words font-medium">{account.name}</p>
                <span className="shrink-0 text-xs text-stone-500">{account.currency}</span>
              </div>
              <p className="mt-2 break-all text-xl font-semibold tabular-nums">
                {account.balance == null ? "Saldo no disponible" : formatMoneyAmount(account.currency, account.balance)}
              </p>
              {account.id === selectedAccountId && <p className="mt-2 text-xs font-medium text-emerald-900">Cuenta de origen seleccionada</p>}
            </li>
          ))}
        </ul>
      ) : <p className="mt-4 text-sm text-stone-600">Elegí una cuenta de origen para ver su saldo.</p>}
    </section>
  );
}
