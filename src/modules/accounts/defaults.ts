import type { AccountView, AccountCurrency } from "@/modules/accounts/domain";

export function preferredAccountId(
  accounts: AccountView[],
  name: string,
  currency: AccountCurrency,
): string {
  const active = accounts.filter(account => account.currency === currency && account.archivedAt == null);
  const exact = active.find(
    (account) =>
      account.name === name,
  );
  if (exact) return exact.id;
  const equivalent = active.filter(account => account.name.trim().localeCompare(name.trim(), "es", { sensitivity: "base" }) === 0);
  return equivalent.length === 1 ? equivalent[0].id : "";
}
