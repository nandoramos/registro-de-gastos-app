// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ExpenseForm } from "@/components/expense-form";
import { ExpenseEditForm } from "@/components/expense-edit-form";
import { ExpenseAmount } from "@/components/expense-amount";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const accounts = [{ id: "account", name: "Itaú pesos", kind: "bank" as const, currency: "UYU" as const }];
const categories = [{ id: "food", name: "Alimentación", systemKey: "food" as const }];
const expense = { id: "expense", operationDate: "2026-10-10", operationTime: null, title: "Compra sintética", note: null, amount: "1200.00", amountBeforeDiscount: "1220.00", discount: "-20.00", currency: "UYU" as const, account: { id: "account", name: "Itaú pesos", currency: "UYU" as const }, category: { id: "food", name: "Alimentación" } };

it("mantiene simple la carga y envía descuento cero sin pedir datos adicionales", async () => {
  const fetchMock = vi.fn().mockResolvedValue(Response.json({ id: "expense", title: "Compra", amount: "1200.00", currency: "UYU" }));
  vi.stubGlobal("fetch", fetchMock);
  const user = userEvent.setup();
  render(<ExpenseForm accounts={accounts} categories={categories} />);
  expect(screen.queryByLabelText("Descuento")).toBeNull();
  await user.type(screen.getByLabelText("Título"), "Compra");
  await user.selectOptions(screen.getByLabelText("Categoría"), "food");
  await user.type(screen.getByLabelText("Importe"), "1200");
  await user.click(screen.getByRole("button", { name: "Registrar gasto" }));
  expect(fetchMock).toHaveBeenCalledOnce();
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ amount: "1200", amountBeforeDiscount: "1200", discount: "0.00" });
});

it.each([
  { first: "Importe sin descuento", firstValue: "1220", second: "Descuento", secondValue: "-20", calculated: "Importe", expected: "1200.00" },
  { first: "Importe", firstValue: "1200", second: "Descuento", secondValue: "-20", calculated: "Importe sin descuento", expected: "1220.00" },
  { first: "Importe", firstValue: "1200", second: "Importe sin descuento", secondValue: "1220", calculated: "Descuento", expected: "-20.00" },
])("calcula $calculated al completar los otros dos importes", async ({ first, firstValue, second, secondValue, calculated, expected }) => {
  const user = userEvent.setup();
  render(<ExpenseForm accounts={accounts} categories={categories} />);
  await user.click(screen.getByRole("button", { name: "Agregar descuento" }));
  await user.type(screen.getByLabelText(first), firstValue);
  await user.type(screen.getByLabelText(second), secondValue);
  await user.tab();
  expect((screen.getByLabelText(calculated) as HTMLInputElement).value).toBe(expected);
});

it("impide guardar tres valores incoherentes sin cambiar lo escrito", async () => {
  const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
  const user = userEvent.setup();
  render(<ExpenseEditForm expense={expense} accounts={accounts} categories={categories} />);
  await user.clear(screen.getByLabelText("Importe"));
  await user.type(screen.getByLabelText("Importe"), "1205");
  await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
  expect((await screen.findByRole("alert")).textContent).toContain("importe sin descuento más el descuento");
  expect(fetchMock).not.toHaveBeenCalled();
  expect((screen.getByLabelText("Importe") as HTMLInputElement).value).toBe("1205");
});

it("edita el descuento, calcula el final faltante y conserva los tres valores al enviar", async () => {
  const fetchMock = vi.fn().mockResolvedValue(Response.json(expense)); vi.stubGlobal("fetch", fetchMock);
  const user = userEvent.setup();
  render(<ExpenseEditForm expense={expense} accounts={accounts} categories={categories} />);
  await user.clear(screen.getByLabelText("Descuento"));
  await user.type(screen.getByLabelText("Descuento"), "-30");
  await user.clear(screen.getByLabelText("Importe"));
  await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
  await screen.findByText(/Cambios guardados/);
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ amount: "1190.00", amountBeforeDiscount: "1220.00", discount: "-30.00" });
});

it("muestra el desglose al pasar el mouse y lo cierra al retirarlo", async () => {
  const user = userEvent.setup();
  render(<ExpenseAmount amount="1200.00" amountBeforeDiscount="1220.00" discount="-20.00" currency="UYU" title="Compra sintética" />);
  const trigger = screen.getByRole("button", { name: /Desglose del importe/ });
  await user.hover(trigger);
  const panel = screen.getByRole("tooltip");
  expect(panel.textContent).toContain("Sin descuento");
  expect(panel.textContent).toContain("1.220,00");
  expect(panel.textContent).toContain("-$20,00");
  expect(panel.textContent).toContain("Importe final");
  await user.unhover(trigger);
  await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());
});

it("abre con toque o foco, permite cerrar con Escape y representa descuento cero", async () => {
  const user = userEvent.setup();
  render(<ExpenseAmount amount="1200.00" currency="UYU" title="Compra simple" />);
  const trigger = screen.getByRole("button", { name: /Desglose del importe/ });
  await user.click(trigger);
  expect(screen.getByRole("tooltip").textContent).toContain("$0,00");
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("tooltip")).toBeNull();
  expect(document.activeElement).toBe(trigger);
  await user.click(trigger);
  expect(screen.getByRole("tooltip")).toBeTruthy();
  await user.click(trigger);
  expect(screen.queryByRole("tooltip")).toBeNull();
  await user.tab();
  await user.tab({ shift: true });
  expect(screen.getByRole("tooltip")).toBeTruthy();
});
