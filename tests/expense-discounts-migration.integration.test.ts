import { expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { readMigrationFiles } from "drizzle-orm/migrator";
import * as schema from "@/db/schema";

it("migra gastos existentes sin cambiar su importe y protege las cargas anteriores", async () => {
  const database = new PGlite();
  const db = drizzle(database, { schema });
  try {
    const migrations = readMigrationFiles({ migrationsFolder: "drizzle" });
    const upgrade = migrations.find(migration => migration.sql.some(statement => statement.includes('ADD COLUMN "amount_before_discount"')))!;
    expect(upgrade).toBeDefined();
    for (const migration of migrations.filter(migration => migration.folderMillis < upgrade.folderMillis)) {
      for (const statement of migration.sql) await database.exec(statement);
    }
    await db.insert(schema.user).values({ id: "legacy", name: "Legacy", email: "legacy@example.test" });
    await db.insert(schema.financialAccount).values({ id: "legacy-account", userId: "legacy", name: "Cuenta sintética", kind: "bank", currency: "UYU" });
    await db.insert(schema.expenseCategory).values({ id: "legacy-category", userId: "legacy", name: "Ejemplo" });
    await db.insert(schema.sourceEvent).values([
      { id: "legacy-event", userId: "legacy", sourceType: "manual", originalPayload: { amount: "1200.50" } },
      { id: "legacy-new-event", userId: "legacy", sourceType: "email", originalPayload: {} },
    ]);
    const insert = (id: string, event: string) => database.query(`INSERT INTO expense (id, user_id, source_event_id, account_id, category_id, operation_date, title, amount, currency) VALUES ($1, 'legacy', $2, 'legacy-account', 'legacy-category', '2026-10-10', 'Compra sintética', '1200.50', 'UYU')`, [id, event]);
    await insert("legacy-expense", "legacy-event");
    for (const statement of upgrade.sql) await database.exec(statement);
    await insert("legacy-new-expense", "legacy-new-event");
    const rows = await database.query("SELECT amount::text, amount_before_discount::text, discount::text FROM expense ORDER BY id");
    expect(rows.rows).toEqual([
      { amount: "1200.50", amount_before_discount: "1200.50", discount: "0.00" },
      { amount: "1200.50", amount_before_discount: "1200.50", discount: "0.00" },
    ]);
    for (const statement of [
      "UPDATE expense SET discount = 1, amount_before_discount = 1199.50",
      "UPDATE expense SET discount = -20, amount_before_discount = 1225",
      "UPDATE expense SET amount_before_discount = 0",
    ]) await expect(database.query(statement)).rejects.toMatchObject({ code: "23514" });
    expect((await db.select().from(schema.sourceEvent)).find(event => event.id === "legacy-event")?.originalPayload).toEqual({ amount: "1200.50" });
  } finally {
    await database.close();
  }
}, 30000);
