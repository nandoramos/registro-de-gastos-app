"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import type { AccountView } from "@/modules/accounts/domain";
import { preferredAccountId } from "@/modules/accounts/defaults";
import type { CategoryView } from "@/modules/categories/domain";
import { resolveExpenseAmounts } from "@/modules/expenses/amounts";
import { normalizeMoneyAmount } from "@/modules/money/decimal";

export const expenseErrorMessages: Record<string, string> = {
  INVALID_DATE: "Ingresá una fecha válida para el gasto.",
  MOVEMENT_VOIDED: "Restaurá el movimiento antes de editarlo.",
  INVALID_TIME: "Ingresá una hora válida.",
  INVALID_TITLE: "Ingresá un título de hasta 120 caracteres.",
  INVALID_NOTE: "La nota puede tener hasta 1000 caracteres.",
  INVALID_AMOUNT: "Ingresá un importe positivo con hasta 2 decimales.",
  INVALID_AMOUNT_BEFORE_DISCOUNT: "Ingresá un importe sin descuento positivo con hasta 2 decimales.",
  INVALID_DISCOUNT: "Ingresá un descuento válido con hasta 2 decimales.",
  INCONSISTENT_EXPENSE_AMOUNTS: "El importe final debe ser igual al importe sin descuento más el descuento.",
  INVALID_CURRENCY: "Elegí una moneda admitida.",
  ACCOUNT_NOT_FOUND: "La cuenta no está disponible, no tiene saldo inicial o la fecha del movimiento es anterior a su fecha inicial. Configurá el saldo o corregí la cuenta o la fecha.",
  CATEGORY_NOT_FOUND: "La categoría elegida ya no está disponible.",
  CURRENCY_MISMATCH: "La moneda debe coincidir con la cuenta de origen.",
};

type TextField = {
  value: string;
  set: Dispatch<SetStateAction<string>>;
};

function suggestedDiscount(original: string): string {
  const normalized = normalizeMoneyAmount(original);
  if (!normalized) return "0.00";
  const cents = BigInt(normalized.replace(".", ""));
  // Two VAT percentage points on a 22%-VAT inclusive price.
  const discountCents = (cents * 2n + 61n) / 122n;
  return (Number(discountCents) / 100).toFixed(2);
}

function netAmount(original: string, discount: string): string {
  const base = normalizeMoneyAmount(original);
  const reduction = /^0+(?:[.,]0{1,2})?$/.test(discount.trim()) ? "0.00" : normalizeMoneyAmount(discount);
  if (!base || !reduction) return "";
  const cents = BigInt(base.replace(".", "")) - BigInt(reduction.replace(".", ""));
  return cents >= 0n ? (Number(cents) / 100).toFixed(2) : "";
}

export type ExpenseFieldsState = {
  operationDate: TextField;
  operationTime: TextField;
  title: TextField;
  note: TextField;
  accountId: TextField;
  categoryId: TextField;
  amount: TextField;
  amountBeforeDiscount: TextField;
  discount: TextField;
  discountEnabled: boolean;
  toggleDiscount: () => void;

};

type InitialExpenseFields = {
  operationDate?: string;
  operationTime?: string;
  title?: string;
  note?: string;
  accountId?: string;
  categoryId?: string;
  amount?: string;
  amountBeforeDiscount?: string;
  discount?: string;
};

export function currentExpenseDateTime() {
  const now = new Date();
  return {
    operationDate: new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Montevideo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now),
    operationTime: new Intl.DateTimeFormat("en-GB", {
      timeZone: "America/Montevideo",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(now),
  };
}

export function useExpenseFields(
  accounts: AccountView[],
  categories: CategoryView[],
  initial: InitialExpenseFields = {},
) {
  const defaults = currentExpenseDateTime();
  const [operationDate, setOperationDate] = useState(
    initial.operationDate ?? defaults.operationDate,
  );
  const [operationTime, setOperationTime] = useState(
    initial.operationTime ?? defaults.operationTime,
  );
  const [title, setTitle] = useState(initial.title ?? "");
  const [note, setNote] = useState(initial.note ?? "");
  const [accountId, setAccountId] = useState(
    initial.accountId ?? preferredAccountId(accounts, "Itaú pesos", "UYU"),
  );
  // Keep the default derived while categories load; an explicit choice wins.
  const defaultCategoryId = categories.find(category => category.systemKey === "food" && !category.archivedAt)?.id ?? "";
  const [categoryChoice, setCategoryChoice] = useState(initial.categoryId);
  const categoryId = categoryChoice ?? defaultCategoryId;
  const setCategoryId: Dispatch<SetStateAction<string>> = value => setCategoryChoice(previous => typeof value === "function" ? value(previous ?? defaultCategoryId) : value);
  const [original, setOriginal] = useState(initial.amountBeforeDiscount ?? initial.amount ?? "");
  const [discount, setDiscount] = useState(
    initial.discount ? initial.discount.replace(/^-/, "") : "0.00",
  );
  const [discountEnabled, setDiscountEnabled] = useState(
    Boolean(initial.discount && Number(initial.discount.replace(",", ".")) !== 0),
  );
  const [discountEdited, setDiscountEdited] = useState(false);
  const selectedAccount = accounts.find(account => account.id === accountId);
  const amount = discountEnabled ? netAmount(original, discount) : original;
  const amounts = resolveExpenseAmounts({
    amount,
    amountBeforeDiscount: original,
    discount: discountEnabled ? (Number(discount.replace(",", ".")) === 0 ? "0.00" : `-${discount}`) : "0.00",
  });

  const setOriginalAmount: Dispatch<SetStateAction<string>> = value => {
    setOriginal(previous => {
      const next = typeof value === "function" ? value(previous) : value;
      if (discountEnabled && !discountEdited) setDiscount(suggestedDiscount(next));
      return next;
    });
  };
  const setDiscountAmount: Dispatch<SetStateAction<string>> = value => {
    setDiscountEdited(true);
    setDiscount(previous => typeof value === "function" ? value(previous) : value);
  };
  function resetDiscount() {
    setDiscountEnabled(false);
    setDiscount("0.00");
    setDiscountEdited(false);
  }
  function toggleDiscount() {
    if (discountEnabled) {
      resetDiscount();
    } else {
      setDiscountEnabled(true);
      setDiscount(suggestedDiscount(original));
      setDiscountEdited(false);
    }
  }

      amount: { value: original, set: setOriginalAmount },
      amountBeforeDiscount: { value: original, set: setOriginalAmount },
      discount: { value: discount, set: setDiscountAmount },
    input: selectedAccount
      ? {
          operationDate, operationTime, title, note, accountId, categoryId,
          amount,
          amountBeforeDiscount: original,
          discount: discountEnabled ? (Number(discount.replace(",", ".")) === 0 ? "0.00" : `-${discount}`) : "0.00",
          currency: selectedAccount.currency,
        }
      : undefined,      <div className="sm:col-span-2">
        <label className="inline-flex min-h-10 items-center gap-3 text-sm font-medium">
          <input type="checkbox" checked={fields.discountEnabled} onChange={fields.toggleDiscount} className="h-5 w-5 accent-emerald-800" />
          Con descuento
        </label>
      </div>
      {fields.discountEnabled && (
        <label className="block text-sm font-medium sm:col-span-2">
          Descuento
          <input inputMode="decimal" value={fields.discount.value} onChange={event => fields.discount.set(event.target.value)} placeholder="0,00" className="mt-2 min-h-12 w-full rounded-xl border border-stone-300 px-4 focus:border-emerald-800 focus:outline-none" />
          <span className="mt-1 block text-xs text-stone-600">Devolución estimada de IVA (22%). Podés editarla o dejarla en 0.</span>
        </label>
      )}

