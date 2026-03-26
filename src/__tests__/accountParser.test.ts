import { describe, it, expect } from "vitest";
import { parseAccounts, parseIncludes, AccountInfo } from "../accountParser";

describe("parseAccounts", () => {
  it("parses open directives", () => {
    const content = [
      "2023-01-01 open Assets:Bank:Checking USD",
      "2023-01-01 open Expenses:Food",
      "2023-01-01 open Income:Salary USD,TWD",
    ].join("\n");

    const accounts = parseAccounts(content);
    expect(accounts).toHaveLength(3);
    expect(accounts[0]).toEqual({ name: "Assets:Bank:Checking", open: true });
    expect(accounts[1]).toEqual({ name: "Expenses:Food", open: true });
    expect(accounts[2]).toEqual({ name: "Income:Salary", open: true });
  });

  it("marks closed accounts", () => {
    const content = [
      "2023-01-01 open Assets:Old",
      "2023-06-01 close Assets:Old",
    ].join("\n");

    const accounts = parseAccounts(content);
    expect(accounts).toHaveLength(1);
    expect(accounts[0]).toEqual({ name: "Assets:Old", open: false });
  });

  it("handles accounts that are opened but not closed", () => {
    const content = [
      "2023-01-01 open Assets:Active",
      "2023-01-01 open Expenses:Food",
      "2023-06-01 close Expenses:Food",
    ].join("\n");

    const accounts = parseAccounts(content);
    const active = accounts.find((a) => a.name === "Assets:Active");
    const food = accounts.find((a) => a.name === "Expenses:Food");
    expect(active?.open).toBe(true);
    expect(food?.open).toBe(false);
  });

  it("returns empty array for content without accounts", () => {
    const content = [
      "; Just a comment",
      "2023-01-01 * \"Lunch\"",
      "  Expenses:Food  10.00 USD",
      "  Assets:Cash",
    ].join("\n");

    expect(parseAccounts(content)).toEqual([]);
  });

  it("handles various date formats", () => {
    const content = "2023-12-31 open Assets:Test";
    const accounts = parseAccounts(content);
    expect(accounts).toHaveLength(1);
    expect(accounts[0].name).toBe("Assets:Test");
  });

  it("deduplicates accounts", () => {
    const content = [
      "2023-01-01 open Assets:Bank",
      "2023-01-01 open Assets:Bank",
    ].join("\n");

    const accounts = parseAccounts(content);
    expect(accounts).toHaveLength(1);
  });
});

describe("parseIncludes", () => {
  it("parses include directives", () => {
    const content = [
      'include "accounts.bean"',
      'include "2023/expenses.beancount"',
      "; not an include",
    ].join("\n");

    const includes = parseIncludes(content);
    expect(includes).toEqual(["accounts.bean", "2023/expenses.beancount"]);
  });

  it("returns empty array when no includes", () => {
    expect(parseIncludes("2023-01-01 open Assets:Bank")).toEqual([]);
  });
});
