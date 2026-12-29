export const initialCategories = [
  ["food", "Alimentación"],
  ["housing", "Alquiler casita de campo"],
  ["transport", "Transporte"],
  ["health", "Salud"],
  ["education", "Educación"],
  ["leisure", "Ocio"],
  ["clothing_personal_care", "Ropa y cuidado personal"],
  ["other", "Otros"],
  ["house_construction", "Casa Nueva"],
  ["mother", "Mama"],
  ["onix_fuel", "Onix - Nafta"],
  ["onix_other", "Onix - Otros"],
  ["natura", "Natura"],
  ["nutrients", "Nutrientes"],
  ["amanita", "Amanita"],
  ["ute", "UTE"],
  ["santander_usd", "Tarjeta Santander Dólares"],
  ["santander_uyu", "Tarjeta Santander Pesos"],
  ["antel_internet", "ANTEL - Internet"],
  ["antel_mobile", "ANTEL - celular"],
  ["ose_country_house", "OSE Casa de campo"],
  ["facu", "Facu"],
  ["manual_adjustment", "Ajuste manual"],
] as const;

export type InitialCategoryKey = (typeof initialCategories)[number][0];

export type CategoryView = {
  id: string;
  name: string;
  systemKey: InitialCategoryKey | null;
  archivedAt?: Date | null;
  isExtra?: boolean;
};

export function validateCategoryName(
  input: unknown,
):
  { ok: true; value: { name: string; isExtra?: boolean } } | { ok: false; error: "INVALID_NAME" } {
  const value = typeof input === "object" && input !== null ? input : {};
  const name =
    "name" in value && typeof value.name === "string" ? value.name.trim() : "";
  if (name.length === 0 || name.length > 80) {
    return { ok: false, error: "INVALID_NAME" };
  }
  const isExtra = "isExtra" in value ? value.isExtra : undefined;
  if (isExtra !== undefined && typeof isExtra !== "boolean") return { ok: false, error: "INVALID_NAME" };
  return { ok: true, value: { name, ...(isExtra === undefined ? {} : { isExtra }) } };
}
