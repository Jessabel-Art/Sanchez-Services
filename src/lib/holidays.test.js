import { describe, it, expect } from "vitest";
import { holidayName, holidaysForYear } from "./holidays";

describe("holidays", () => {
  it("knows the fixed and floating holidays (2026, 2027)", () => {
    expect(holidayName("2026-12-25")).toBe("Christmas Day");
    expect(holidayName("2026-11-26")).toBe("Thanksgiving");
    expect(holidayName("2026-11-27")).toBe("Day after Thanksgiving");
    expect(holidayName("2027-01-18")).toBe("Martin Luther King Jr. Day");
    expect(holidayName("2027-02-15")).toBe("Presidents' Day");
    expect(holidayName("2027-05-31")).toBe("Memorial Day");
    expect(holidayName("2027-08-09")).toBe("Victory Day (RI)");
    expect(holidayName("2027-09-06")).toBe("Labor Day");
    expect(holidayName("2027-10-11")).toBe("Indigenous Peoples' Day");
    expect(holidayName("2027-11-25")).toBe("Thanksgiving");
  });
  it("accepts Date objects and returns null on ordinary days", () => {
    expect(holidayName(new Date(2027, 6, 4))).toBe("Independence Day");
    expect(holidayName("2027-03-10")).toBeNull();
    expect(holidaysForYear(2028).size).toBe(15);
  });
});
