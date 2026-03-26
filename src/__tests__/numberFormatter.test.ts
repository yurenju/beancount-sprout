import { describe, it, expect } from "vitest";
import { insertCommas } from "../numberFormatter";

describe("insertCommas", () => {
  it("adds commas to integers", () => {
    expect(insertCommas("1000")).toBe("1,000");
    expect(insertCommas("10000")).toBe("10,000");
    expect(insertCommas("1000000")).toBe("1,000,000");
  });

  it("adds commas to numbers with decimals", () => {
    expect(insertCommas("1234567.89")).toBe("1,234,567.89");
    expect(insertCommas("10000.00")).toBe("10,000.00");
  });

  it("does not modify small numbers", () => {
    expect(insertCommas("999")).toBe("999");
    expect(insertCommas("0")).toBe("0");
    expect(insertCommas("12.34")).toBe("12.34");
  });

  it("handles negative numbers", () => {
    expect(insertCommas("-10000")).toBe("-10,000");
    expect(insertCommas("-1234567.89")).toBe("-1,234,567.89");
  });

  it("normalizes existing commas", () => {
    expect(insertCommas("1,0,00")).toBe("1,000");
    expect(insertCommas("1,000")).toBe("1,000");
    expect(insertCommas("10,00.00")).toBe("1,000.00");
  });

  it("handles positive sign", () => {
    expect(insertCommas("+10000")).toBe("+10,000");
  });
});
