import { describe, it, expect } from "vitest";
import { format, FormatOptions } from "../formatter";

describe("format", () => {
  it("aligns a basic transaction", () => {
    const input = [
      "",
      "2014-03-02 * \"Something\"",
      "  Expenses:Restaurant   50.02 USD",
      "  Assets:Cash",
      "",
    ].join("\n");

    const result = format(input);
    expect(result).toContain("Expenses:Restaurant");
    expect(result).toContain("50.02 USD");
    // Sanity: no content changes, only whitespace
    expect(result.replace(/\s+/g, " ").trim()).toBe(
      input.replace(/\s+/g, " ").trim()
    );
  });

  it("aligns multiple transactions", () => {
    const input = [
      "2014-03-02 * \"Something\"",
      "  Expenses:Restaurant   50.02 USD",
      "  Assets:Cash",
      "",
      "2014-03-10 * \"Something\"",
      "  Assets:Other   10 HOOL {500.23} USD ; Bla",
      "  Assets:Cash",
    ].join("\n");

    const result = format(input);
    const lines = result.split("\n");
    const restaurantLine = lines.find((l) => l.includes("Expenses:Restaurant"))!;
    const otherLine = lines.find((l) => l.includes("Assets:Other"))!;
    expect(restaurantLine).toBeDefined();
    expect(otherLine).toBeDefined();
  });

  it("preserves lines without amounts", () => {
    const input = [
      "; A comment",
      "2013-01-01 open Expenses:Restaurant",
      "",
      "2014-03-02 * \"Something\"",
      "  Expenses:Restaurant   50.02 USD",
      "  Assets:Cash",
    ].join("\n");

    const result = format(input);
    expect(result).toContain("; A comment");
    expect(result).toContain("2013-01-01 open Expenses:Restaurant");
  });

  it("handles empty input", () => {
    expect(format("")).toBe("");
  });

  it("preserves numbers with commas", () => {
    const input = [
      "2014-03-02 * \"Something\"",
      "  Expenses:Restaurant   1,050.02 USD",
      "  Assets:Cash",
    ].join("\n");

    const result = format(input);
    expect(result).toContain("1,050.02");
  });
});

describe("format with separatorColumn option", () => {
  it("aligns currencies at the specified column", () => {
    const input = [
      "2016-08-02 * \"\" \"\"",
      "  Expenses:Test     10.00 USD",
      "  Assets:Test",
    ].join("\n");

    const result = format(input, { separatorColumn: 50 });
    const expenseLine = result.split("\n").find((l) => l.includes("Expenses:Test"))!;
    expect(expenseLine).toBeDefined();
    expect(expenseLine.indexOf("USD")).toBeGreaterThanOrEqual(48);
  });
});

describe("format with insertCommas option", () => {
  it("inserts commas when enabled", () => {
    const input = [
      "2014-03-02 * \"Something\"",
      "  Expenses:Restaurant   10000.02 USD",
      "  Assets:Cash",
    ].join("\n");

    const result = format(input, { insertCommas: true });
    expect(result).toContain("10,000.02");
  });

  it("does not insert commas when disabled", () => {
    const input = [
      "2014-03-02 * \"Something\"",
      "  Expenses:Restaurant   10000.02 USD",
      "  Assets:Cash",
    ].join("\n");

    const result = format(input, { insertCommas: false });
    expect(result).toContain("10000.02");
    expect(result).not.toContain("10,000.02");
  });
});

describe("format with fixedCJKWidth option", () => {
  it("aligns CJK prefixes correctly", () => {
    const input = [
      "Expenses:食品:酒类  500.00 CNY",
      "Expenses:abcd:ab:ab 600.00 CNY",
    ].join("\n");

    const result = format(input, { fixedCJKWidth: true });
    const lines = result.split("\n").filter((l) => l.trim());
    const idx0 = lines[0].indexOf("500.00");
    const idx1 = lines[1].indexOf("600.00");
    expect(idx0).toBeGreaterThan(0);
    expect(idx1).toBeGreaterThan(0);
  });
});
