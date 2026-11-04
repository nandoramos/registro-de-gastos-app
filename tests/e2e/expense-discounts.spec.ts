import { expect, test } from "@playwright/test";

test.beforeEach(async ({ context }) => {
  await context.addCookies([{ name: "e2e_session", value: "synthetic-transfer-user", url: "http://localhost:3000" }]);
});

test("carga un descuento, consulta el desglose y edita con validación en escritorio y móvil", async ({ page }, testInfo) => {
  let submitted: Record<string, unknown> = {};
  await page.route("**/api/expenses", async route => {
    submitted = route.request().postDataJSON();
    await route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ id: "e2e-expense", title: "Almuerzo", currency: "UYU", ...submitted }) });
  });
  await page.goto("/e2e/transfer?form=expense");
  await page.getByLabel("Título").fill("Almuerzo");
  await page.getByLabel("Categoría").selectOption("e2e-food");
  await page.getByRole("button", { name: "Agregar descuento" }).click();
  await page.getByLabel("Importe sin descuento", { exact: true }).fill("270");
  await page.getByLabel("Descuento", { exact: true }).fill("-20");
  await page.getByLabel("Descuento", { exact: true }).press("Tab");
  await expect(page.getByLabel("Importe", { exact: true })).toHaveValue("250.00");
  await page.getByRole("button", { name: "Registrar gasto", exact: true }).click();
  await expect(page.getByText("Gasto registrado", { exact: true })).toBeVisible();
  expect(submitted).toMatchObject({ amount: "250.00", amountBeforeDiscount: "270.00", discount: "-20.00" });

  const detail = { id: "e2e-expense", voidedAt: null, operationDate: "2026-10-28", operationTime: "12:35:00", title: "Almuerzo", note: null, amount: "250.00", amountBeforeDiscount: "270.00", discount: "-20.00", currency: "UYU", account: { id: "e2e-bank-uyu", name: "Itaú pesos", currency: "UYU" }, category: { id: "e2e-food", name: "Alimentación" }, source: { type: "manual", receivedAt: "2026-10-28T15:35:00Z", original: submitted }, history: [] };
  let updated: Record<string, unknown> | undefined;
  await page.route("**/api/expenses/e2e-expense", async route => {
    if (route.request().method() === "PATCH") updated = route.request().postDataJSON();
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ...detail, ...updated }) });
  });
  await page.goto("/e2e/movements");
  const trigger = page.getByRole("button", { name: /Desglose del importe de Almuerzo/ });
  if (testInfo.project.name === "mobile") await trigger.tap();
  else await trigger.hover();
  const tooltip = page.getByRole("tooltip");
  await expect(tooltip).toContainText("Sin descuento$270,00");
  await expect(tooltip).toContainText("Descuento-$20,00");
  await expect(tooltip).toContainText("Importe final$250,00");
  const box = (await tooltip.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.screenshot({ path: testInfo.outputPath("desglose.png") });
  await page.keyboard.press("Escape");
  await expect(tooltip).toBeHidden();
  await page.getByRole("button", { name: "Filtros", exact: true }).focus();
  for (let step = 0; step < 5 && !(await trigger.evaluate(element => element === document.activeElement)); step++) {
    await page.keyboard.press("Tab");
  }
  await expect(trigger).toBeFocused();
  await expect(tooltip).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Editar Almuerzo" }).click();
  await page.getByLabel("Importe", { exact: true }).fill("245");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("importe sin descuento más el descuento");
  expect(updated).toBeUndefined();
  await page.getByLabel("Descuento", { exact: true }).fill("-30");
  await page.getByLabel("Importe", { exact: true }).fill("");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  expect(updated).toMatchObject({ amount: "240.00", amountBeforeDiscount: "270.00", discount: "-30.00" });
});
