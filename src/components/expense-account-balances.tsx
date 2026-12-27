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
    <section aria-labelledby={headingId} className="min-w-0 rounded-2xl border border-line bg-surface p-6">
      <h2 id={headingId} className="font-semibold">Saldos de las cuentas</h2>
      <p className="mt-2 text-sm leading-6 text-muted">Según los movimientos registrados.</p>
      {visibleAccounts.length > 0 ? (
        <ul className="mt-4 grid gap-3">
          {visibleAccounts.map(account => (
            <li key={account.id} className={`min-w-0 rounded-xl border p-4 ${account.id === selectedAccountId ? "border-line bg-petrol" : "border-line bg-petrol"}`}>
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 break-words font-medium">{account.name}</p>
                <span className="shrink-0 text-xs text-muted">{account.currency}</span>
              </div>
              <p className="mt-2 break-all text-xl font-semibold tabular-nums">
                {account.balance == null ? "Saldo no disponible" : formatMoneyAmount(account.currency, account.balance)}
              </p>
              {account.id === selectedAccountId && <p className="mt-2 text-xs font-medium text-foreground">Cuenta de origen seleccionada</p>}
            </li>
          ))}
        </ul>
      ) : <p className="mt-4 text-sm text-muted">Elegí una cuenta de origen para ver su saldo.</p>}
    </section>
  );
}
