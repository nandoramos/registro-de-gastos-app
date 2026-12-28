import { describe, expect, it } from "vitest";
import { validateCategoryName } from "@/modules/categories/domain";

describe("extra category classification", () => {
  it("defaults to monthly when the flag is absent", () => {
    expect(validateCategoryName({ name: "Alimentación" })).toEqual({ ok: true, value: { name: "Alimentación" } });
  });
  it("accepts extra and monthly classifications", () => {
    expect(validateCategoryName({ name: "Patente", isExtra: true })).toEqual({ ok: true, value: { name: "Patente", isExtra: true } });
    expect(validateCategoryName({ name: "Patente", isExtra: false })).toEqual({ ok: true, value: { name: "Patente", isExtra: false } });
  });
  it("rejects invalid classifications", () => {
    expect(validateCategoryName({ name: "Patente", isExtra: "yes" })).toEqual({ ok: false, error: "INVALID_NAME" });
  });
});
