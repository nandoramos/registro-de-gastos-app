// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ExpenseForm } from "@/components/expense-form";
import { currentExpenseDateTime } from "@/components/expense-fields";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const accounts = [
  {
    id: "account-uyu",
    name: "Itaú pesos",
    kind: "bank" as const,
    currency: "UYU" as const,
  },
  {
    id: "account-usd",
    name: "Efectivo dólares",
    kind: "cash" as const,
    currency: "USD" as const,
  },
];
const defaultAndAlternativeAccounts = [
  { ...accounts[0], id: "wallet-uyu", name: "Billetera", kind: "cash" as const },
  { ...accounts[1] },
  { id: "itau-uyu", name: "Itaú pesos", kind: "bank" as const, currency: "UYU" as const, archivedAt: null },
];
const categories = [
  { id: "food", name: "Alimentación", systemKey: "food" as const },
];

describe("formulario de gasto manual", () => {
  it("conserva los campos al actualizar categorías y bloquea una selección archivada", async () => {
    const user = userEvent.setup();
    const view = render(<ExpenseForm accounts={accounts} categories={categories} />);
    await user.type(screen.getByLabelText("Título"), "Borrador sintético");
    await user.type(screen.getByLabelText("Importe"), "12.34");
    await user.selectOptions(screen.getByLabelText("Categoría"), "food");
    view.rerender(<ExpenseForm accounts={accounts} categories={[{ ...categories[0], name: "Comida actualizada", archivedAt: new Date() }]} />);
    expect((screen.getByLabelText("Título") as HTMLInputElement).value).toBe("Borrador sintético");
    expect((screen.getByLabelText("Importe") as HTMLInputElement).value).toBe("12.34");
    expect((screen.getByLabelText("Categoría") as HTMLSelectElement).value).toBe("food");
    expect((screen.getByRole("button", { name: "Registrar gasto" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole("alert").textContent).toContain("Elegí otra categoría");
  });
  it("prepara fecha y hora actuales en la zona horaria de Montevideo", () => {
    expect(currentExpenseDateTime()).toMatchObject({
      operationDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      operationTime: expect.stringMatching(/^\d{2}:\d{2}$/),
    });
  });
  it("advierte si el gasto supera el saldo, pero permite registrarlo", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ id: "expense", title: "Compra", amount: "120.00", currency: "UYU" }, { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    render(<ExpenseForm accounts={[{ ...accounts[0], balance: "100.00" }]} categories={categories} />);
    await user.clear(screen.getByLabelText("Fecha"));
    await user.type(screen.getByLabelText("Fecha"), "2026-10-18");
    await user.type(screen.getByLabelText("Título"), "Compra");
    await user.type(screen.getByLabelText("Importe"), "120");
    await user.selectOptions(screen.getByLabelText("Categoría"), "food");
    expect(screen.getByText(/saldo negativo/i)).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Registrar gasto" }));
    expect(fetchMock).toHaveBeenCalled();
  });

  it("sugiere la fecha y hora actuales y preselecciona Alimentación", () => {
    render(<ExpenseForm accounts={accounts} categories={categories} />);
    expect((screen.getByLabelText("Fecha") as HTMLInputElement).value).not.toBe("");
    expect((screen.getByLabelText("Hora (opcional)") as HTMLInputElement).value).not.toBe("");
    expect((screen.getByLabelText("Categoría") as HTMLSelectElement).value).toBe("food");
    expect(screen.getByRole("button", { name: "Guardar pendiente" })).toBeTruthy();
  });

  it("preselecciona Itaú pesos cuando está activa, aunque no sea la primera cuenta", () => {
    render(<ExpenseForm accounts={defaultAndAlternativeAccounts} categories={categories} />);
    expect((screen.getByLabelText("Cuenta de origen") as HTMLSelectElement).value).toBe("itau-uyu");
  });

  it.each(["Itau pesos", "ITAU PESOS", "  itau pesos  "])("reconoce la cuenta predeterminada aunque se llame %s", (name) => {
    render(<ExpenseForm accounts={[accounts[1], { ...accounts[0], name }]} categories={categories} />);
    expect((screen.getByLabelText("Cuenta de origen") as HTMLSelectElement).value).toBe("account-uyu");
  });

  it("no adivina una cuenta cuando dos nombres equivalentes resultan ambiguos", () => {
    render(<ExpenseForm accounts={[{ ...accounts[0], id: "one", name: "Itau pesos" }, { ...accounts[0], id: "two", name: "ITAU PESOS" }]} categories={categories} />);
    expect((screen.getByLabelText("Cuenta de origen") as HTMLSelectElement).value).toBe("");
  });

  it("selecciona Alimentación al terminar de cargar sin perder el borrador ni reemplazar una selección manual", async () => {
    const user = userEvent.setup();
    const health = { id: "health", name: "Salud", systemKey: "health" as const };
    const view = render(<ExpenseForm accounts={accounts} categories={[]} categoriesReady={false} />);
    await user.type(screen.getByLabelText("Título"), "Compra de ejemplo");
    view.rerender(<ExpenseForm accounts={accounts} categories={[health, ...categories]} />);
    expect((screen.getByLabelText("Categoría") as HTMLSelectElement).value).toBe("food");
    expect((screen.getByLabelText("Título") as HTMLInputElement).value).toBe("Compra de ejemplo");
    await user.selectOptions(screen.getByLabelText("Categoría"), "health");
    view.rerender(<ExpenseForm accounts={accounts} categories={[{ ...categories[0], name: "Comida" }, health]} />);
    expect((screen.getByLabelText("Categoría") as HTMLSelectElement).value).toBe("health");
    await user.selectOptions(screen.getByLabelText("Categoría"), "");
    view.rerender(<ExpenseForm accounts={accounts} categories={[health, ...categories]} />);
    expect((screen.getByLabelText("Categoría") as HTMLSelectElement).value).toBe("");
  });

  it("mantiene Alimentación como preferencia al renombrarla y no elige otra si falta o está archivada", () => {
    const health = { id: "health", name: "Salud", systemKey: "health" as const };
    const view = render(<ExpenseForm accounts={accounts} categories={[health, { ...categories[0], name: "Comida" }]} />);
    expect((screen.getByLabelText("Categoría") as HTMLSelectElement).value).toBe("food");
    view.rerender(<ExpenseForm accounts={accounts} categories={[health]} />);
    expect((screen.getByLabelText("Categoría") as HTMLSelectElement).value).toBe("");
    view.rerender(<ExpenseForm accounts={accounts} categories={[health, { ...categories[0], archivedAt: new Date() }]} />);
    expect((screen.getByLabelText("Categoría") as HTMLSelectElement).value).toBe("");
  });

  it("restablece Itaú pesos y Alimentación después de guardar otra cuenta y categoría", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ id: "expense", title: "Compra", amount: "10.00", currency: "UYU" }));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(<ExpenseForm accounts={defaultAndAlternativeAccounts} categories={[...categories, { id: "health", name: "Salud", systemKey: "health" }]} />);
    await user.type(screen.getByLabelText("Título"), "Compra");
    await user.type(screen.getByLabelText("Importe"), "10");
    await user.selectOptions(screen.getByLabelText("Cuenta de origen"), "wallet-uyu");
    await user.selectOptions(screen.getByLabelText("Categoría"), "health");
    await user.click(screen.getByRole("button", { name: "Registrar gasto" }));
    await screen.findByRole("link", { name: "Ver detalle y evidencia" });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ accountId: "wallet-uyu", categoryId: "health" });
    expect((screen.getByLabelText("Cuenta de origen") as HTMLSelectElement).value).toBe("itau-uyu");
    expect((screen.getByLabelText("Categoría") as HTMLSelectElement).value).toBe("food");
  });

  it("permite elegir otra cuenta y no elige una cuenta distinta si falta o está archivada la predeterminada", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<ExpenseForm accounts={defaultAndAlternativeAccounts} categories={categories} />);
    const accountSelect = screen.getByLabelText("Cuenta de origen") as HTMLSelectElement;
    await user.selectOptions(accountSelect, "wallet-uyu");
    expect(accountSelect.value).toBe("wallet-uyu");
    unmount();

    const alternative = { ...accounts[0], id: "wallet-uyu", name: "Billetera", kind: "cash" as const };
    const missing = render(<ExpenseForm accounts={[alternative]} categories={categories} />);
    expect((screen.getByLabelText("Cuenta de origen") as HTMLSelectElement).value).toBe("");
    missing.unmount();

    render(<ExpenseForm accounts={[alternative, { ...defaultAndAlternativeAccounts[2], archivedAt: new Date() }]} categories={categories} />);
    expect((screen.getByLabelText("Cuenta de origen") as HTMLSelectElement).value).toBe("");
  });

  it("advierte el saldo negativo con formatos de miles inequívocos", async () => {
    const user = userEvent.setup();
    render(<ExpenseForm accounts={[{ ...accounts[0], balance: "1000.00" }]} categories={categories} />);
    await user.type(screen.getByLabelText("Importe"), "1.200,50");
    expect(screen.getByText(/saldo negativo/i)).toBeTruthy();
  });
  it("envía datos estructurados como texto decimal y muestra el acceso al registro", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json(
        {
          id: "expense-1",
          operationDate: "2026-10-18",
          operationTime: "14:35:00",
          title: "Mercado sintético",
          note: "Compra ficticia",
          amount: "42.50",
          amountBeforeDiscount: "42.50",
          discount: "0.00",
          currency: "USD",
          account: {
            id: "account-usd",
            name: "Efectivo dólares",
            currency: "USD",
          },
          category: { id: "food", name: "Alimentación" },
          source: {
            type: "manual",
            receivedAt: "2026-10-22T12:00:00.000Z",
            original: {},
          },
        },
        { status: 201 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();

    render(<ExpenseForm accounts={accounts} categories={categories} />);
    await user.clear(screen.getByLabelText("Fecha"));
    await user.type(screen.getByLabelText("Fecha"), "2026-10-18");
    await user.clear(screen.getByLabelText("Hora (opcional)"));
    await user.type(screen.getByLabelText("Hora (opcional)"), "14:35");
    await user.type(screen.getByLabelText("Título"), "Mercado sintético");
    await user.type(
      screen.getByLabelText("Nota (opcional)"),
      "Compra ficticia",
    );
    await user.selectOptions(
      screen.getByLabelText("Cuenta de origen"),
      "account-usd",
    );
    await user.selectOptions(screen.getByLabelText("Categoría"), "food");
    await user.type(screen.getByLabelText("Importe"), "42.50");

    expect(screen.getByText("USD", { selector: "output" })).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Registrar gasto" }));

    const detailLink = await screen.findByRole("link", {
      name: "Ver detalle y evidencia",
    });
    expect(detailLink.getAttribute("href")).toBe("/privado/gastos/expense-1");
    expect(screen.getByText("U$S 42,50")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/expenses",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          operationDate: "2026-10-18",
          operationTime: "14:35",
          title: "Mercado sintético",
          note: "Compra ficticia",
          accountId: "account-usd",
          categoryId: "food",
          amount: "42.50",
          amountBeforeDiscount: "42.50",
          discount: "0.00",
          currency: "USD",
        }),
      }),
    );
    expect((screen.getByLabelText("Importe") as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText("Categoría") as HTMLSelectElement).value).toBe("food");
  });

  it("muestra una validación del servidor sin perder el formulario", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          Response.json({ error: "CURRENCY_MISMATCH" }, { status: 422 }),
        ),
    );
    const user = userEvent.setup();

    render(<ExpenseForm accounts={accounts} categories={categories} />);
    await user.clear(screen.getByLabelText("Fecha"));
    await user.type(screen.getByLabelText("Fecha"), "2026-10-18");
    await user.type(screen.getByLabelText("Título"), "Compra sintética");
    await user.type(screen.getByLabelText("Importe"), "10");
    await user.selectOptions(screen.getByLabelText("Categoría"), "food");
    await user.click(screen.getByRole("button", { name: "Registrar gasto" }));

    expect((await screen.findByRole("alert")).textContent).toContain(
      "La moneda debe coincidir con la cuenta",
    );
    expect((screen.getByLabelText("Título") as HTMLInputElement).value).toBe(
      "Compra sintética",
    );
  });
});
