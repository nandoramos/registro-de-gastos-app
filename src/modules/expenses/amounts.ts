import { formatScaledInteger, normalizeMoneyAmount, parseBalanceCents } from "@/modules/money/decimal";

export type ExpenseAmounts = {
  amount: string;
  amountBeforeDiscount: string;
  discount: string;
};
export type ExpenseAmountsInput = Partial<Record<keyof ExpenseAmounts, unknown>>;
export type ExpenseAmountsError = "INVALID_AMOUNT" | "INVALID_AMOUNT_BEFORE_DISCOUNT" | "INVALID_DISCOUNT" | "INCONSISTENT_EXPENSE_AMOUNTS";
type Result = { ok: true; value: ExpenseAmounts } | { ok: false; error: ExpenseAmountsError };

function normalizeDiscount(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const text = value.trim();
  if (/^-?0+(?:[.,]0{1,2})?$/.test(text)) return "0.00";
  if (!text.startsWith("-")) return undefined;
  const absolute = normalizeMoneyAmount(text.slice(1));
  return absolute ? `-${absolute}` : undefined;
}

export function resolveExpenseAmounts(input: ExpenseAmountsInput): Result {
  const present = (value: unknown) => value !== undefined && value !== "";
  let amount = present(input.amount) ? normalizeMoneyAmount(input.amount) : undefined;
  let before = present(input.amountBeforeDiscount) ? normalizeMoneyAmount(input.amountBeforeDiscount) : undefined;
  let discount = present(input.discount) ? normalizeDiscount(input.discount) : undefined;
  if (present(input.amount) && !amount) return { ok: false, error: "INVALID_AMOUNT" };
  if (present(input.amountBeforeDiscount) && !before) return { ok: false, error: "INVALID_AMOUNT_BEFORE_DISCOUNT" };
  if (present(input.discount) && !discount) return { ok: false, error: "INVALID_DISCOUNT" };

  // Legacy callers and simple entries keep their final debit and a zero discount.
  if (amount && !present(input.amountBeforeDiscount) && !present(input.discount)) {
    return { ok: true, value: { amount, amountBeforeDiscount: amount, discount: "0.00" } };
  }
  const format = (value: bigint) => formatScaledInteger(value, 2);
  if (before && discount && !amount) amount = normalizeMoneyAmount(format(parseBalanceCents(before) + parseBalanceCents(discount)));
  if (amount && discount && !before) before = normalizeMoneyAmount(format(parseBalanceCents(amount) - parseBalanceCents(discount)));
  if (amount && before && !discount) discount = normalizeDiscount(format(parseBalanceCents(amount) - parseBalanceCents(before)));
  if (!amount) return { ok: false, error: "INVALID_AMOUNT" };
  if (!before) return { ok: false, error: "INVALID_AMOUNT_BEFORE_DISCOUNT" };
  if (!discount) return { ok: false, error: "INVALID_DISCOUNT" };
  if (parseBalanceCents(amount) !== parseBalanceCents(before) + parseBalanceCents(discount)) {
    return { ok: false, error: "INCONSISTENT_EXPENSE_AMOUNTS" };
  }
  return { ok: true, value: { amount, amountBeforeDiscount: before, discount } };
}
