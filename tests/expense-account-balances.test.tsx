// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ExpenseForm } from "@/components/expense-form";
import type { AccountView } from "@/modules/accounts/domain";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const accounts: AccountView[] = [
  { id: "wallet", name: "Billetera", kind: "cash", currency: "UYU", balance: "500.00" },
  { id: "usd", name: "Prex dólares", kind: "bank", currency: "USD", balance: "1234.56" },
  { id: "bank", name: "Itaú pesos", kind: "bank", currency: "UYU", balance: "1000.00" },
  { id: "cash", name: "Efectivo dólares", kind: "cash", currency: "USD", balance: "-20.15" },
];
const categories = [{ id: "food", name: "Alimentación", systemKey: "food" as const }];
const balances = () => within(screen.getByRole("region", { name: "Saldos de las cuentas" }));

describe("saldos al registrar un gasto", () => {
  it("muestra Itaú pesos y Billetera y reemplaza la tercera cuenta según el origen, sin duplicar", async () => {
    const user = userEvent.setup();
    render(<ExpenseForm accounts={accounts} categories={categories} />);
    expect(balances().getAllByRole("listitem").map(row => row.textContent)).toEqual([
      expect.stringContaining("Itaú pesos"), expect.stringContaining("Billetera"),
    ]);
    expect(balances().getByText("$1.000,00")).toBeTruthy();
    expect(balances().getByText("$500,00")).toBeTruthy();
    const origin = screen.getByRole("combobox", { name: "Cuenta de origen" });
    await user.selectOptions(origin, "usd");
    expect(balances().getAllByRole("listitem")).toHaveLength(3);
    expect(balances().getByText("U$S 1.234,56")).toBeTruthy();
    expect(balances().getByText("USD")).toBeTruthy();
    await user.selectOptions(origin, "cash");
    expect(balances().queryByText("Prex dólares")).toBeNull();
    expect(balances().getByText("-U$S 20,15")).toBeTruthy();
    await user.selectOptions(origin, "wallet");
    expect(balances().getAllByRole("listitem")).toHaveLength(2);
    await user.selectOptions(origin, "");
    expect(balances().getAllByRole("listitem")).toHaveLength(2);
  });

  it("conserva el saldo al escribir y toma los valores refrescados después de registrar", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ id: "expense", title: "Compra sintética", amount: "10.00", currency: "UYU" })));
    const view = render(<ExpenseForm accounts={accounts} categories={categories} />);
    await user.type(screen.getByLabelText("Título"), "Compra sintética");
    await user.type(screen.getByLabelText("Importe"), "10");
    expect(balances().getByText("$1.000,00")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Registrar gasto" }));
    await screen.findByText("Gasto registrado");
    view.rerender(<ExpenseForm accounts={accounts.map(account => account.id === "bank" ? { ...account, balance: "990.00" } : account)} categories={categories} />);
    expect(balances().getByText("$990,00")).toBeTruthy();
    expect(balances().getByText("$500,00")).toBeTruthy();
  });

  it("distingue saldo cero de saldo desconocido y reconoce variantes de los nombres", () => {
    render(<ExpenseForm accounts={[
      { ...accounts[2], name: "  ITAU PESOS  ", balance: "0.00" },
      { ...accounts[0], name: "billetera", balance: null },
    ]} categories={categories} />);
    expect(balances().getByText("$0,00")).toBeTruthy();
    expect(balances().getByText("Saldo no disponible")).toBeTruthy();
  });

  it("omite referencias ausentes o archivadas sin inventar saldos", async () => {
    const user = userEvent.setup();
    render(<ExpenseForm accounts={[accounts[1], { ...accounts[0], archivedAt: new Date() }]} categories={categories} />);
    expect(balances().queryAllByRole("listitem")).toHaveLength(0);
    await user.selectOptions(screen.getByRole("combobox", { name: "Cuenta de origen" }), "usd");
    expect(balances().getAllByRole("listitem")).toHaveLength(1);
    expect(balances().getByText("U$S 1.234,56")).toBeTruthy();
    expect(balances().queryByText("Billetera")).toBeNull();
  });
});
