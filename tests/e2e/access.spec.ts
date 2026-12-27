import { expect, test } from "@playwright/test";

test("la página publica un favicon válido para la pestaña del navegador", async ({ page }) => {
  await page.goto("/login");
  const icon = page.locator('head link[rel="icon"][href*="favicon.ico"]');
  await expect(icon).toHaveAttribute("href", /favicon\.ico/);
  const response = await page.request.get((await icon.getAttribute("href"))!);
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toContain("image/");
  expect([...(await response.body()).subarray(0, 4)]).toEqual([0, 0, 1, 0]);
});

test("la pantalla de acceso cabe en el viewport configurado", async ({
  page,
}) => {
  await page.goto("/login");
  const logo = page.getByRole("img", { name: "Biyuya" });
  await expect(logo).toBeVisible();
  await expect.poll(() => logo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Entender tus gastos",
  );
  await expect(
    page.getByRole("button", { name: "Continuar con Google" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});
test("no muestra contenido privado sin sesión", async ({ page }) => {
  await page.goto("/privado");
  await expect(page).toHaveURL(/\/login/);
  await expect(
    page.getByRole("heading", { name: "Este es tu espacio." }),
  ).toHaveCount(0);
});
test("un fallo de ingreso muestra un mensaje y permite reintentar", async ({
  page,
}) => {
  await page.route("**/api/auth/**", (route) =>
    route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: "AUTH_UNAVAILABLE" }),
    }),
  );
  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Continuar con Google" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "No pudimos iniciar sesión",
  );
  await expect(
    page.getByRole("button", { name: "Continuar con Google" }),
  ).toBeEnabled();
});
test("distingue indisponibilidad temporal de una cuenta no autorizada", async ({
  page,
}) => {
  await page.goto("/login?error=unavailable");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "temporalmente",
  );
  await expect(page.getByRole("main").getByRole("alert")).not.toContainText(
    "cuenta habilitada",
  );
});


test("publica la identidad Biyuya y los iconos de instalación", async ({ page }) => {
  await page.goto("/login");
  await expect(page).toHaveTitle("Biyuya");
  const manifestLink = page.locator('head link[rel="manifest"]');
  const response = await page.request.get((await manifestLink.getAttribute("href"))!);
  expect(response.ok()).toBe(true);
  const manifest = await response.json();
  expect(manifest.name).toBe("Biyuya");
  expect(manifest.icons.map((icon: { sizes: string }) => icon.sizes)).toEqual(["192x192", "512x512"]);
  const apple = await page.locator('head link[rel="apple-touch-icon"]').getAttribute("href");
  for (const url of [...manifest.icons.map((icon: { src: string }) => icon.src), apple]) {
    const icon = await page.request.get(url);
    expect(icon.ok()).toBe(true);
    expect(icon.headers()["content-type"]).toContain("image/png");
    expect([...(await icon.body()).subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
  }
  const svg = await page.request.get("/brand/favicon.svg");
  expect(svg.ok()).toBe(true);
  expect(svg.headers()["content-type"]).toContain("image/svg+xml");
});

test("Mandarina suave mantiene contraste nocturno y el logo correcto en el acceso", async ({ page }) => {
  await page.goto("/login");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(16, 44, 60)");
  await expect(page.getByRole("img", { name: "Biyuya" })).toHaveAttribute("src", "/brand/logo-dark.svg");
  const signIn = page.getByRole("button", { name: "Continuar con Google" });
  await expect(signIn).toHaveCSS("background-color", "rgb(255, 180, 84)");
  await expect(signIn).toHaveCSS("color", "rgb(16, 44, 60)");
  await signIn.focus();
  await expect(signIn).toBeFocused();
});
