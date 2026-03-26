import { describe, it, expect } from "vitest";
import { parseIncludes } from "../accountParser";

describe("parseIncludes for document links", () => {
  it("parses .bean extension", () => {
    const content = 'include "accounts.bean"';
    expect(parseIncludes(content)).toEqual(["accounts.bean"]);
  });

  it("parses .beancount extension", () => {
    const content = 'include "accounts.beancount"';
    expect(parseIncludes(content)).toEqual(["accounts.beancount"]);
  });

  it("parses paths with directories", () => {
    const content = 'include "2023/q1/expenses.bean"';
    expect(parseIncludes(content)).toEqual(["2023/q1/expenses.bean"]);
  });

  it("handles multiple includes", () => {
    const content = [
      'include "a.bean"',
      "",
      "2023-01-01 open Assets:Bank",
      "",
      'include "b.beancount"',
    ].join("\n");

    expect(parseIncludes(content)).toEqual(["a.bean", "b.beancount"]);
  });

  it("ignores include in comments", () => {
    const content = '; include "should-ignore.bean"';
    expect(parseIncludes(content)).toEqual([]);
  });
});
