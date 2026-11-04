import { expect, it } from "vitest";
import { resolveExpenseAmounts } from "@/modules/expenses/amounts";

it.each([
  [{ amount: "1200" }, { amount: "1200.00", amountBeforeDiscount: "1200.00", discount: "0.00" }],
  [{ amountBeforeDiscount: "1220", discount: "-20" }, { amount: "1200.00", amountBeforeDiscount: "1220.00", discount: "-20.00" }],
  [{ amount: "1200", discount: "-20" }, { amount: "1200.00", amountBeforeDiscount: "1220.00", discount: "-20.00" }],
  [{ amount: "1200", amountBeforeDiscount: "1220" }, { amount: "1200.00", amountBeforeDiscount: "1220.00", discount: "-20.00" }],
  [{ amount: "0,10", amountBeforeDiscount: "0,30", discount: "-0,20" }, { amount: "0.10", amountBeforeDiscount: "0.30", discount: "-0.20" }],
  [{ amount: "9999999999999999.98", amountBeforeDiscount: "9999999999999999.99", discount: "-0.01" }, { amount: "9999999999999999.98", amountBeforeDiscount: "9999999999999999.99", discount: "-0.01" }],
])("resuelve importes exactos con datos reales: %j", (input, expected) => {
  expect(resolveExpenseAmounts(input)).toEqual({ ok: true, value: expected });
});

it.each([
  [{ amount: "1205", amountBeforeDiscount: "1220", discount: "-20" }, "INCONSISTENT_EXPENSE_AMOUNTS"],
  [{ amount: "1200", amountBeforeDiscount: "1180", discount: "20" }, "INVALID_DISCOUNT"],
  [{ amount: "0", amountBeforeDiscount: "20", discount: "-20" }, "INVALID_AMOUNT"],
  [{ amount: "1", amountBeforeDiscount: "0", discount: "0" }, "INVALID_AMOUNT_BEFORE_DISCOUNT"],
  [{ amount: "1", amountBeforeDiscount: "1.001", discount: "0" }, "INVALID_AMOUNT_BEFORE_DISCOUNT"],
  [{ amount: "1", amountBeforeDiscount: "1.00", discount: "-0.001" }, "INVALID_DISCOUNT"],
  [{ amount: "1", discount: 0 }, "INVALID_DISCOUNT"],
  [{ amountBeforeDiscount: "20", discount: "-20" }, "INVALID_AMOUNT"],
  [{ amount: "9999999999999999.99", discount: "-0.01" }, "INVALID_AMOUNT_BEFORE_DISCOUNT"],
])("rechaza importes inválidos sin corregirlos silenciosamente: %j", (input, error) => {
  expect(resolveExpenseAmounts(input)).toEqual({ ok: false, error });
});
