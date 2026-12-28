"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import type { AccountView } from "@/modules/accounts/domain";
import { preferredAccountId } from "@/modules/accounts/defaults";
import type { CategoryView } from "@/modules/categories/domain";
import { resolveExpenseAmounts } from "@/modules/expenses/amounts";
import { formatScaledInteger, normalizeMoneyAmount } from "@/modules/money/decimal";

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

function discountFromForm(value: string): string {
  const magnitude = normalizeMoneyAmount(value);
  return magnitude ? `-${magnitude}` : value;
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
  calculateMissingAmount: () => void;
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
  const [discount, setDiscount] = useState(initial.discount?.replace(/^-/, "") ?? "0.00");
  const [discountEnabled, setDiscountEnabled] = useState(Boolean(initial.discount && Number(initial.discount) !== 0));
  const [discountEdited, setDiscountEdited] = useState(false);
  const selectedAccount = accounts.find(account => account.id === accountId);

  const normalizedOriginal = normalizeMoneyAmount(original);
  const normalizedDiscount = /^0+(?:[.,]0{1,2})?$/.test(discount.trim()) ? "0.00" : normalizeMoneyAmount(discount);
  const originalCents = normalizedOriginal ? BigInt(normalizedOriginal.replace(".", "")) : undefined;
  const discountCents = normalizedDiscount ? BigInt(normalizedDiscount.replace(".", "")) : undefined;
  const finalCents = originalCents !== undefined && discountCents !== undefined && originalCents > discountCents
    ? originalCents - (discountEnabled ? discountCents : 0n)
    : undefined;
  const amount = discountEnabled
    ? finalCents === undefined ? "" : formatScaledInteger(finalCents, 2)
    : original;
  const signedDiscount = discountEnabled
    ? discountCents === 0n ? "0.00" : `-${discount}`
    : "0.00";
  const amounts = resolveExpenseAmounts({
    amount, amountBeforeDiscount: original, discount: signedDiscount,
  });

  function suggestDiscount(value: string): string {
    const normalized = normalizeMoneyAmount(value);
    if (!normalized) return "0.00";
    const cents = BigInt(normalized.replace(".", ""));
    return formatScaledInteger((cents * 2n + 61n) / 122n, 2);
  }
  const setOriginalAmount: Dispatch<SetStateAction<string>> = value => {
    const next = typeof value === "function" ? value(original) : value;
    setOriginal(next);
    if (discountEnabled && !discountEdited) setDiscount(suggestDiscount(next));
  };
  const setDiscountAmount: Dispatch<SetStateAction<string>> = value => {
    setDiscountEdited(true);
    setDiscount(value);
  };
  function resetDiscount() {
    setDiscountEnabled(false);
    setDiscount("0.00");
    setDiscountEdited(false);
  }
  function toggleDiscount() {
    if (discountEnabled) resetDiscount();
    else {
      setDiscountEnabled(true);
      setDiscount(suggestDiscount(original));
      setDiscountEdited(false);
    }
  }

  return {
    fields: {
      operationDate: { value: operationDate, set: setOperationDate },
      operationTime: { value: operationTime, set: setOperationTime },
      title: { value: title, set: setTitle },
      note: { value: note, set: setNote },
      accountId: { value: accountId, set: setAccountId },
      categoryId: { value: categoryId, set: setCategoryId },
      amount: { value: original, set: setOriginalAmount },
      amountBeforeDiscount: { value: original, set: setOriginalAmount },
      discount: { value: discount, set: setDiscountAmount },
      discountEnabled, toggleDiscount,
    } satisfies ExpenseFieldsState,
    selectedAccount,
    resetCategory: () => setCategoryChoice(undefined),
    resetDiscount,
    amountError: discountEnabled && !amounts.ok ? amounts.error : undefined,
    input: selectedAccount ? {
      operationDate, operationTime, title, note, accountId, categoryId,
      amount, amountBeforeDiscount: original, discount: signedDiscount,
      currency: selectedAccount.currency,
    } : undefined,
  };
}

export function ExpenseFields({
  fields,
  accounts,
  categories,
  allowRetainedArchivedCategory = true,
  categoriesReady = true,
  retainedCategoryId,
  onCategoryChange,
}: {
  fields: ExpenseFieldsState;
  accounts: AccountView[];
  categories: CategoryView[];
  allowRetainedArchivedCategory?: boolean;
  categoriesReady?: boolean;
  retainedCategoryId?: string;
  onCategoryChange?: () => void;
}) {
  const selectedAccount = accounts.find(
    (account) => account.id === fields.accountId.value,
  );

  return (
    <>
      <label className="block text-sm font-medium">
        Fecha
        <input
          type="date"
          required
          value={fields.operationDate.value}
          onChange={(event) => fields.operationDate.set(event.target.value)}
          className="mt-2 min-h-12 w-full rounded-xl border border-stone-300 px-4 focus:border-emerald-800 focus:outline-none"
        />
      </label>
      <label className="block text-sm font-medium">
        Hora (opcional)
        <input
          type="time"
          value={fields.operationTime.value}
          onChange={(event) => fields.operationTime.set(event.target.value)}
          className="mt-2 min-h-12 w-full rounded-xl border border-stone-300 px-4 focus:border-emerald-800 focus:outline-none"
        />
      </label>
      <label className="block text-sm font-medium sm:col-span-2">
        Título
        <input
          required
          maxLength={120}
          value={fields.title.value}
          onChange={(event) => fields.title.set(event.target.value)}
          placeholder="Ej. Compra en supermercado"
          className="mt-2 min-h-12 w-full rounded-xl border border-stone-300 px-4 focus:border-emerald-800 focus:outline-none"
        />
      </label>
      <label className="block text-sm font-medium">
        Cuenta de origen
        <select
          required
          value={fields.accountId.value}
          onChange={(event) => fields.accountId.set(event.target.value)}
          className="mt-2 min-h-12 w-full rounded-xl border border-stone-300 bg-white px-4 focus:border-emerald-800 focus:outline-none"
        >
          <option value="">Seleccioná una cuenta</option>
          {accounts.map((account) => (
            <option key={account.id} value={account.id} disabled={Boolean(account.archivedAt) && account.id !== fields.accountId.value}>
              {account.name} · {account.currency}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-medium">
        Categoría
        <select
          required
          disabled={!categoriesReady}
          value={fields.categoryId.value}
          onChange={(event) => { fields.categoryId.set(event.target.value); onCategoryChange?.(); }}
          className="mt-2 min-h-12 w-full rounded-xl border border-stone-300 bg-white px-4 focus:border-emerald-800 focus:outline-none"
        >
          <option value="">Elegí una categoría</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id} disabled={Boolean(category.archivedAt) && (!allowRetainedArchivedCategory || category.id !== (retainedCategoryId ?? fields.categoryId.value))}>
              {category.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm font-medium">
        Importe
        <input
          required
          inputMode="decimal"
          value={fields.amount.value}
          onChange={(event) => fields.amount.set(event.target.value)}
          
          placeholder="0,00"
          className="mt-2 min-h-12 w-full rounded-xl border border-stone-300 px-4 focus:border-emerald-800 focus:outline-none"
        />
      </label>
      <div className="self-end rounded-xl bg-stone-100 px-4 py-3 text-sm">
        Moneda de la cuenta
        <output className="ml-2 font-semibold">
          {selectedAccount?.currency ?? "—"}
        </output>
      </div>
      <div className="sm:col-span-2">
        <button type="button" onClick={fields.toggleDiscount} className="min-h-10 text-sm font-semibold text-emerald-900 underline underline-offset-4">
          {fields.discountEnabled ? "Quitar descuento" : "Agregar descuento"}
        </button>
        {fields.discountEnabled && <p className="mt-1 text-sm text-stone-600">Completá dos campos: el tercero se calcula al salir del campo. Podés ingresar el descuento con o sin signo menos; se resta del importe sin descuento.</p>}
      </div>
      {fields.discountEnabled && <>
        <label className="block text-sm font-medium">
          Importe sin descuento
          <input inputMode="decimal" value={fields.amountBeforeDiscount.value} onChange={event => fields.amountBeforeDiscount.set(event.target.value)}  placeholder="0,00" className="mt-2 min-h-12 w-full rounded-xl border border-stone-300 px-4 focus:border-emerald-800 focus:outline-none" />
        </label>
        <label className="block text-sm font-medium">
          Descuento
          <input value={fields.discount.value} onChange={event => fields.discount.set(event.target.value)} onBlur={fields.calculateMissingAmount} placeholder="-0,00" className="mt-2 min-h-12 w-full rounded-xl border border-stone-300 px-4 focus:border-emerald-800 focus:outline-none" />
        </label>
      </>}
      <label className="block text-sm font-medium sm:col-span-2">
        Nota (opcional)
        <textarea
          maxLength={1000}
          value={fields.note.value}
          onChange={(event) => fields.note.set(event.target.value)}
          rows={3}
          className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3 focus:border-emerald-800 focus:outline-none"
        />
      </label>
    </>
  );
}      <div className="sm:col-span-2">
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



      <label className="block text-sm font-medium sm:col-span-2">
        Nota (opcional)
        <textarea
          maxLength={1000}
          value={fields.note.value}
          onChange={(event) => fields.note.set(event.target.value)}
          rows={3}
          className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3 focus:border-emerald-800 focus:outline-none"
        />
      </label>
    </>
  );
}      <div className="sm:col-span-2">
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


