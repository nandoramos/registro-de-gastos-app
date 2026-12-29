import { describe, expect, it } from "vitest";
import { dueDate, nextMonth } from "./service";

describe("recurring month calculations", () => {
  it("uses the configured due day", () => {
    expect(dueDate("2027-01", 10)).toBe("2027-01-10");
    expect(dueDate("2027-01", 24)).toBe("2027-01-24");
  });
  it("caps the due date at the last day of short months", () => {
    expect(dueDate("2027-02", 31)).toBe("2027-02-28");
    expect(dueDate("2028-02", 31)).toBe("2028-02-29");
  });
  it("advances across year boundaries", () => {
    expect(nextMonth("2027-12")).toBe("2028-01");
  });
});
