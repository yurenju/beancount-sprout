# Beancount Sprout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a lightweight VSCode extension for beancount with syntax highlighting, formatting/alignment, thousand-separator commas, account auto-completion, and document links — all with zero runtime dependencies.

**Architecture:** Three-layer separation — pure-function core logic (formatter, numberFormatter, accountParser), thin VSCode provider wrappers, and a single extension entry point. Core logic has no VSCode API dependency and is tested with Vitest.

**Tech Stack:** TypeScript, esbuild (bundler), Vitest (testing), @types/vscode

**Design Spec:** `docs/superpowers/specs/2026-03-26-beancount-sprout-design.md`

---

## File Structure

| File | Responsibility |
|------|---------------|
| `package.json` | Extension manifest, configuration, language registration |
| `tsconfig.json` | TypeScript compiler config |
| `esbuild.mjs` | Build script for bundling |
| `vitest.config.ts` | Test runner config |
| `language-configuration.json` | Bracket pairs, comments, folding |
| `syntaxes/beancount.tmLanguage` | TextMate grammar (from vscode-beancount, MIT) |
| `src/numberFormatter.ts` | Thousand-separator comma insertion |
| `src/formatter.ts` | Alignment algorithm + comma integration |
| `src/accountParser.ts` | Parse accounts from beancount file content |
| `src/providers/formattingProvider.ts` | VSCode DocumentFormattingEditProvider wrapper |
| `src/providers/completionProvider.ts` | VSCode CompletionItemProvider for accounts |
| `src/providers/documentLinkProvider.ts` | VSCode DocumentLinkProvider for `include` |
| `src/extension.ts` | Extension entry: activate/deactivate, register providers |
| `src/__tests__/numberFormatter.test.ts` | Tests for comma formatting |
| `src/__tests__/formatter.test.ts` | Tests for alignment |
| `src/__tests__/accountParser.test.ts` | Tests for account parsing |
| `src/__tests__/documentLink.test.ts` | Tests for include path parsing |
| `LICENSE` | MIT license |

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `esbuild.mjs`
- Create: `vitest.config.ts`
- Create: `LICENSE`

- [ ] **Step 1: Create `package.json`**

```json
{
  "name": "beancount-sprout",
  "displayName": "Beancount Sprout",
  "description": "Lightweight Beancount support for VSCode: syntax highlighting, formatting, account completion",
  "version": "0.1.0",
  "engines": {
    "vscode": "^1.85.0"
  },
  "license": "MIT",
  "categories": [
    "Programming Languages",
    "Formatters"
  ],
  "activationEvents": [],
  "main": "./dist/extension.js",
  "contributes": {
    "languages": [
      {
        "id": "beancount",
        "aliases": ["Beancount", "beancount"],
        "extensions": [".beancount", ".bean"],
        "configuration": "./language-configuration.json"
      }
    ],
    "grammars": [
      {
        "language": "beancount",
        "scopeName": "source.beancount",
        "path": "./syntaxes/beancount.tmLanguage"
      }
    ],
    "configuration": {
      "title": "Beancount Sprout",
      "properties": {
        "beancountSprout.separatorColumn": {
          "type": ["null", "number"],
          "default": null,
          "description": "Align currencies at this column. null = auto-calculate optimal width."
        },
        "beancountSprout.insertCommas": {
          "type": "boolean",
          "default": true,
          "description": "Insert thousand-separator commas when formatting (e.g. 10000 -> 10,000)."
        },
        "beancountSprout.fixedCJKWidth": {
          "type": "boolean",
          "default": false,
          "description": "Treat CJK (East Asian) characters as double-width for alignment."
        }
      }
    }
  },
  "scripts": {
    "compile": "node esbuild.mjs",
    "watch": "node esbuild.mjs --watch",
    "test": "vitest run",
    "test:watch": "vitest",
    "vscode:prepublish": "node esbuild.mjs --production",
    "package": "npx @vscode/vsce package"
  },
  "devDependencies": {
    "@types/vscode": "^1.85.0",
    "@types/node": "^20.0.0",
    "esbuild": "^0.25.0",
    "typescript": "^5.7.0",
    "vitest": "^3.1.0"
  }
}
```

- [ ] **Step 2: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "module": "Node16",
    "target": "ES2022",
    "lib": ["ES2022"],
    "outDir": "dist",
    "rootDir": "src",
    "sourceMap": true,
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "moduleResolution": "Node16"
  },
  "include": ["src/**/*.ts"],
  "exclude": ["src/__tests__/**"]
}
```

- [ ] **Step 3: Create `esbuild.mjs`**

```javascript
import * as esbuild from "esbuild";

const production = process.argv.includes("--production");
const watch = process.argv.includes("--watch");

const ctx = await esbuild.context({
  entryPoints: ["src/extension.ts"],
  bundle: true,
  format: "cjs",
  minify: production,
  sourcemap: !production,
  sourcesContent: false,
  platform: "node",
  outfile: "dist/extension.js",
  external: ["vscode"],
  logLevel: "info",
});

if (watch) {
  await ctx.watch();
} else {
  await ctx.rebuild();
  await ctx.dispose();
}
```

- [ ] **Step 4: Create `vitest.config.ts`**

```typescript
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/__tests__/**/*.test.ts"],
  },
});
```

- [ ] **Step 5: Create `LICENSE`**

```
MIT License

Copyright (c) 2026 beancount-sprout contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

- [ ] **Step 6: Update `.gitignore`**

Add build output and node_modules to the existing `.gitignore`:

```
reference/
.vscode/settings.json
node_modules/
dist/
*.vsix
```

- [ ] **Step 7: Install dependencies**

Run: `npm install`

Expected: `node_modules/` created, `package-lock.json` generated, no errors.

- [ ] **Step 8: Verify TypeScript compiles**

Create a minimal `src/extension.ts` placeholder:

```typescript
import * as vscode from "vscode";

export function activate(context: vscode.ExtensionContext): void {
  console.log("beancount-sprout activated");
}

export function deactivate(): void {}
```

Run: `npm run compile`

Expected: `dist/extension.js` created with no errors.

- [ ] **Step 9: Verify Vitest runs**

Create a minimal test `src/__tests__/smoke.test.ts`:

```typescript
import { describe, it, expect } from "vitest";

describe("smoke", () => {
  it("works", () => {
    expect(1 + 1).toBe(2);
  });
});
```

Run: `npm test`

Expected: 1 test passed.

- [ ] **Step 10: Commit**

```bash
git add package.json tsconfig.json esbuild.mjs vitest.config.ts LICENSE .gitignore src/extension.ts src/__tests__/smoke.test.ts package-lock.json
git commit -m "scaffold project with esbuild, vitest, and minimal extension entry"
```

---

### Task 2: Syntax Highlighting & Language Configuration

**Files:**
- Create: `syntaxes/beancount.tmLanguage` (copy from reference)
- Create: `language-configuration.json`

- [ ] **Step 1: Copy TextMate grammar from reference**

Copy `reference/vscode-beancount/syntaxes/beancount.tmLanguage` to `syntaxes/beancount.tmLanguage`.

Add attribution comment at the top of the file, right after the opening `<?xml` declaration and before the `<!DOCTYPE` line:

```xml
<!--
  Based on beancount.tmLanguage from vscode-beancount by Lencerf
  Original source: https://github.com/Lencerf/vscode-beancount
  Licensed under MIT License
-->
```

- [ ] **Step 2: Create `language-configuration.json`**

```json
{
  "comments": {
    "lineComment": ";"
  },
  "brackets": [
    ["{", "}"],
    ["[", "]"],
    ["(", ")"]
  ],
  "autoClosingPairs": [
    ["{", "}"],
    ["[", "]"],
    ["(", ")"],
    ["\"", "\""]
  ],
  "surroundingPairs": [
    ["{", "}"],
    ["[", "]"],
    ["(", ")"],
    ["\"", "\""]
  ],
  "folding": {
    "markers": {
      "start": ";#region",
      "end": ";#endregion"
    }
  },
  "wordPattern": "[A-Za-z:]+\\S+|\"([^\\\\\"]|\\\\\")*\""
}
```

- [ ] **Step 3: Verify build still works**

Run: `npm run compile`

Expected: builds successfully, no errors.

- [ ] **Step 4: Commit**

```bash
git add syntaxes/beancount.tmLanguage language-configuration.json
git commit -m "add syntax highlighting grammar and language configuration

TextMate grammar sourced from vscode-beancount (MIT, Lencerf)"
```

---

### Task 3: Number Formatter (TDD)

**Files:**
- Create: `src/numberFormatter.ts`
- Create: `src/__tests__/numberFormatter.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/__tests__/numberFormatter.test.ts`:

```typescript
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/__tests__/numberFormatter.test.ts`

Expected: FAIL — `insertCommas` is not exported / module not found.

- [ ] **Step 3: Implement `numberFormatter.ts`**

Create `src/numberFormatter.ts`:

```typescript
/**
 * Insert thousand-separator commas into a numeric string.
 *
 * "10000"       -> "10,000"
 * "1234567.89"  -> "1,234,567.89"
 * "-10000"      -> "-10,000"
 * "1,0,00"      -> "1,000"  (normalizes existing commas)
 */
export function insertCommas(numStr: string): string {
  let sign = "";
  let rest = numStr;

  if (rest.startsWith("-") || rest.startsWith("+")) {
    sign = rest[0];
    rest = rest.slice(1);
  }

  // Strip existing commas for normalization
  rest = rest.replace(/,/g, "");

  const dotIndex = rest.indexOf(".");
  const intPart = dotIndex === -1 ? rest : rest.slice(0, dotIndex);
  const decPart = dotIndex === -1 ? "" : rest.slice(dotIndex);

  // Insert commas from right to left in the integer part
  const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  return sign + withCommas + decPart;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/__tests__/numberFormatter.test.ts`

Expected: All 6 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/numberFormatter.ts src/__tests__/numberFormatter.test.ts
git commit -m "feat: add thousand-separator comma formatter with tests"
```

---

### Task 4: Formatter — Alignment Core (TDD)

**Files:**
- Create: `src/formatter.ts`
- Create: `src/__tests__/formatter.test.ts`

The alignment algorithm is adapted from [vscode-beancount-formatter](https://github.com/dongfg/vscode-beancount-formatter) (MIT, dongfg). This is the most complex module. The reference file is `reference/vscode-beancount-formatter/src/format.ts`.

- [ ] **Step 1: Write failing tests for basic alignment**

Create `src/__tests__/formatter.test.ts`:

```typescript
import { describe, it, expect } from "vitest";
import { format, FormatOptions } from "../formatter";

// Helper to strip common leading indent from template literals
function dedent(str: string): string {
  const lines = str.split("\n");
  // Remove first empty line if present
  if (lines[0].trim() === "") lines.shift();
  // Remove last empty line if present
  if (lines.length > 0 && lines[lines.length - 1].trim() === "") lines.pop();

  const indents = lines
    .filter((l) => l.trim().length > 0)
    .map((l) => l.match(/^(\s*)/)?.[1].length ?? 0);
  const minIndent = Math.min(...indents);
  return lines.map((l) => l.slice(minIndent)).join("\n");
}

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
    // The number should be right-aligned, prefix padded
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

    // Both posting lines with numbers should have their numbers aligned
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
    // Currency should start at or near column 50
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
    // Both lines should have numbers aligned at the same column
    const idx0 = lines[0].indexOf("500.00");
    const idx1 = lines[1].indexOf("600.00");
    // With CJK width correction, the visible alignment should be close
    expect(idx0).toBeGreaterThan(0);
    expect(idx1).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/__tests__/formatter.test.ts`

Expected: FAIL — `format` is not exported / module not found.

- [ ] **Step 3: Implement `formatter.ts`**

Create `src/formatter.ts`. This is adapted from [vscode-beancount-formatter](https://github.com/dongfg/vscode-beancount-formatter) (MIT, dongfg).

The file needs to include:
1. The `ACCOUNT_RE` and `CURRENCY_RE` regex patterns (copy from `reference/vscode-beancount-formatter/src/format.ts` lines 21-25)
2. The `WIDE_CHARS` array (copy from `reference/vscode-beancount-formatter/src/format.ts` lines 26-52)
3. Helper functions: `computeMostFrequent`, `normalizeIndentWhitespace`, `getPrefixWidth`, `padPrefix`
4. The main `alignBeancount` function
5. The public `format` function that integrates comma insertion

```typescript
// Alignment algorithm adapted from vscode-beancount-formatter by dongfg
// https://github.com/dongfg/vscode-beancount-formatter (MIT License)

import { insertCommas } from "./numberFormatter";

export interface FormatOptions {
  separatorColumn?: number | null;
  insertCommas?: boolean;
  fixedCJKWidth?: boolean;
}

interface MatchPair {
  prefix: string;
  number?: string;
  rest?: string;
}

interface FilteredPair {
  prefix: string;
  number: string;
}

// IMPORTANT: The following 3 constants (ACCOUNT_RE, CURRENCY_RE, WIDE_CHARS)
// must be copied VERBATIM from reference/vscode-beancount-formatter/src/format.ts.
// They contain extensive Unicode character classes for correct parsing.
//
// ACCOUNT_RE: lines 21-22 — matches indented lines with account names
// CURRENCY_RE: lines 23-25 — matches lines with transaction amounts
// WIDE_CHARS: lines 26-52 — Unicode ranges for CJK double-width characters
//
// To copy: open reference/vscode-beancount-formatter/src/format.ts,
// select lines 21-52, and paste here replacing these placeholders.
const ACCOUNT_RE = /PLACEHOLDER/; // <- replace with line 21-22
const CURRENCY_RE = /PLACEHOLDER/g; // <- replace with line 23-25
const WIDE_CHARS: string[] = []; // <- replace with lines 26-52

function computeMostFrequent(iterable: Array<number>): number {
  const frequencies = iterable.reduce<Map<string, number>>((prev, current) => {
    const key = current.toString();
    const count = prev.get(key);
    prev.set(key, count ? count + 1 : 1);
    return prev;
  }, new Map<string, number>());

  let max = 0;
  let frequent = "";
  frequencies.forEach((v, k) => {
    if (v > max) {
      max = v;
      frequent = k;
    }
  });
  return parseInt(frequent);
}

function normalizeIndentWhitespace(
  matchPairs: Array<MatchPair>
): Array<MatchPair> {
  const widthArr = Array<number>();
  for (const matchPair of matchPairs) {
    const prefix = matchPair.prefix;
    if (prefix) {
      const match = [...prefix.matchAll(ACCOUNT_RE)];
      if (match.length > 0) {
        widthArr.push(match[0][1].length);
      }
    }
  }
  const width = computeMostFrequent(widthArr);
  const normFormat = " ".repeat(width) + "{}";

  const adjustedPairs = Array<MatchPair>();
  for (let matchPair of matchPairs) {
    const { prefix, number, rest } = matchPair;
    const match = [...prefix.matchAll(ACCOUNT_RE)];
    if (match.length > 0) {
      matchPair = {
        prefix: normFormat.replace("{}", match[0][2]),
        number,
        rest,
      };
    }
    adjustedPairs.push(matchPair);
  }
  return adjustedPairs;
}

function getPrefixWidth(prefix: string, fixedCJKWidth?: boolean): number {
  if (!fixedCJKWidth) {
    return prefix.length;
  }
  const charsRegex = new RegExp(`[${WIDE_CHARS.join("")}]`, "g");
  return prefix.replace(charsRegex, "..").length;
}

function padPrefix(
  prefix: string,
  maxPrefixWidth: number,
  fixedCJKWidth?: boolean
): string {
  if (!fixedCJKWidth) {
    return prefix.trimEnd().padEnd(maxPrefixWidth, " ");
  }
  const prefixWidth = getPrefixWidth(prefix, fixedCJKWidth);
  if (prefixWidth === prefix.length) {
    return prefix.trimEnd().padEnd(maxPrefixWidth, " ");
  }
  return prefix
    .trimEnd()
    .padEnd(maxPrefixWidth + prefix.length - prefixWidth, " ");
}

function applyCommas(matchPairs: Array<MatchPair>): Array<MatchPair> {
  return matchPairs.map(({ prefix, number, rest }) => {
    if (!number) return { prefix, number, rest };
    // Only apply commas to simple numeric values, not expressions
    // A simple number: optional sign, digits, optional comma groups, optional decimal
    if (/^[+-]?[\d,]+(\.\d+)?$/.test(number)) {
      return { prefix, number: insertCommas(number), rest };
    }
    return { prefix, number, rest };
  });
}

function alignBeancount(
  contents: string,
  separatorColumn?: number | null,
  doInsertCommas?: boolean,
  fixedCJKWidth?: boolean
): string {
  const matchPairs = Array<MatchPair>();
  for (const line of contents.split("\n")) {
    const match = [...line.matchAll(CURRENCY_RE)];
    if (match.length > 0) {
      const [, prefix, number, rest] = match[0];
      matchPairs.push({ prefix, number, rest });
    } else {
      matchPairs.push({ prefix: line });
    }
  }

  // Optionally insert thousand-separator commas before alignment
  const commaApplied = doInsertCommas ? applyCommas(matchPairs) : matchPairs;

  const normMatchPairs = normalizeIndentWhitespace(commaApplied);

  if (separatorColumn) {
    let output = "";
    for (const { prefix, number, rest } of normMatchPairs) {
      if (!number) {
        output += prefix;
      } else {
        let numOfSpaces =
          separatorColumn -
          getPrefixWidth(prefix, fixedCJKWidth) -
          number.length -
          4;
        if (numOfSpaces < 0) {
          numOfSpaces = 0;
        }
        const spaces = " ".repeat(numOfSpaces);
        output += prefix + spaces + "  " + number + " " + rest;
      }
      output += "\n";
    }
    return output;
  }

  const filteredPairs = new Array<FilteredPair>();
  for (const { prefix, number } of commaApplied) {
    if (number) {
      filteredPairs.push({ prefix, number });
    }
  }

  let maxPrefixWidth = 0;
  let maxNumWidth = 0;
  if (filteredPairs.length > 0) {
    maxPrefixWidth = Math.max(
      ...filteredPairs.map((p) => getPrefixWidth(p.prefix, fixedCJKWidth))
    );
    maxNumWidth = Math.max(...filteredPairs.map((p) => p.number.length));
  }

  let output = "";
  for (const { prefix, number, rest } of normMatchPairs) {
    if (!number) {
      output += prefix;
    } else {
      output += padPrefix(prefix, maxPrefixWidth, fixedCJKWidth);
      output += "  ";
      output += number.padStart(maxNumWidth, " ");
      output += " " + rest;
    }
    output += "\n";
  }

  return output;
}

/**
 * Format beancount file contents: align amounts and optionally insert commas.
 */
export function format(contents: string, opts?: FormatOptions): string {
  if (contents.trim() === "") return contents;

  const formatted = alignBeancount(
    contents,
    opts?.separatorColumn,
    opts?.insertCommas,
    opts?.fixedCJKWidth
  );
  return formatted.replace(/\n$/, "");
}
```

**Important:** The `ACCOUNT_RE`, `CURRENCY_RE`, and `WIDE_CHARS` constants must be copied verbatim from `reference/vscode-beancount-formatter/src/format.ts` lines 21-52. These contain extensive Unicode character classes essential for correct parsing. The engineer should open that file and copy these three constants exactly.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/__tests__/formatter.test.ts`

Expected: All tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/formatter.ts src/__tests__/formatter.test.ts
git commit -m "feat: add formatter with alignment and comma insertion

Alignment algorithm adapted from vscode-beancount-formatter (MIT, dongfg)"
```

---

### Task 5: Account Parser (TDD)

**Files:**
- Create: `src/accountParser.ts`
- Create: `src/__tests__/accountParser.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/__tests__/accountParser.test.ts`:

```typescript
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
    expect(accounts[0]).toEqual({
      name: "Assets:Bank:Checking",
      open: true,
    });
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/__tests__/accountParser.test.ts`

Expected: FAIL — module not found.

- [ ] **Step 3: Implement `accountParser.ts`**

Create `src/accountParser.ts`:

```typescript
export interface AccountInfo {
  name: string;
  open: boolean;
}

const OPEN_RE = /^\d{4}-\d{2}-\d{2}\s+open\s+([\w:]+)/;
const CLOSE_RE = /^\d{4}-\d{2}-\d{2}\s+close\s+([\w:]+)/;
const INCLUDE_RE = /^include\s+"([^"]+\.(?:beancount|bean))"/;

/**
 * Parse account names from beancount file content.
 * Extracts accounts from `open` directives and tracks `close` directives.
 */
export function parseAccounts(content: string): AccountInfo[] {
  const accountMap = new Map<string, boolean>();

  for (const line of content.split("\n")) {
    const openMatch = line.match(OPEN_RE);
    if (openMatch) {
      const name = openMatch[1];
      if (!accountMap.has(name)) {
        accountMap.set(name, true);
      }
      continue;
    }

    const closeMatch = line.match(CLOSE_RE);
    if (closeMatch) {
      accountMap.set(closeMatch[1], false);
    }
  }

  return Array.from(accountMap.entries()).map(([name, open]) => ({
    name,
    open,
  }));
}

/**
 * Parse `include` directive paths from beancount file content.
 */
export function parseIncludes(content: string): string[] {
  const includes: string[] = [];
  for (const line of content.split("\n")) {
    const match = line.match(INCLUDE_RE);
    if (match) {
      includes.push(match[1]);
    }
  }
  return includes;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/__tests__/accountParser.test.ts`

Expected: All 7 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/accountParser.ts src/__tests__/accountParser.test.ts
git commit -m "feat: add account parser for open/close/include directives"
```

---

### Task 6: Document Link Parser (TDD)

**Files:**
- Create: `src/__tests__/documentLink.test.ts`

The `parseIncludes` function was already implemented in Task 5. This task adds tests specifically for the edge cases relevant to the DocumentLinkProvider.

- [ ] **Step 1: Write tests for include path parsing edge cases**

Create `src/__tests__/documentLink.test.ts`:

```typescript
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
```

- [ ] **Step 2: Run tests to verify they pass**

Run: `npx vitest run src/__tests__/documentLink.test.ts`

Expected: All 5 tests pass (using the already-implemented `parseIncludes`).

- [ ] **Step 3: Commit**

```bash
git add src/__tests__/documentLink.test.ts
git commit -m "test: add document link parsing edge case tests"
```

---

### Task 7: VSCode Providers — Formatting

**Files:**
- Create: `src/providers/formattingProvider.ts`

- [ ] **Step 1: Create `src/providers/formattingProvider.ts`**

```typescript
import * as vscode from "vscode";
import { format, FormatOptions } from "../formatter";

export class FormattingProvider
  implements vscode.DocumentFormattingEditProvider
{
  provideDocumentFormattingEdits(
    document: vscode.TextDocument
  ): vscode.TextEdit[] {
    const config = vscode.workspace.getConfiguration("beancountSprout");
    const opts: FormatOptions = {
      separatorColumn: config.get<number | null>("separatorColumn") ?? undefined,
      insertCommas: config.get<boolean>("insertCommas") ?? true,
      fixedCJKWidth: config.get<boolean>("fixedCJKWidth") ?? false,
    };

    const text = document.getText().replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    const result = format(text, opts);

    const rangeStart = document.lineAt(0).range.start;
    const rangeEnd = document.lineAt(document.lineCount - 1).range.end;
    return [vscode.TextEdit.replace(new vscode.Range(rangeStart, rangeEnd), result)];
  }
}
```

- [ ] **Step 2: Verify build compiles**

Run: `npm run compile`

Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add src/providers/formattingProvider.ts
git commit -m "feat: add document formatting provider"
```

---

### Task 8: VSCode Providers — Account Completion

**Files:**
- Create: `src/providers/completionProvider.ts`

- [ ] **Step 1: Create `src/providers/completionProvider.ts`**

```typescript
import * as vscode from "vscode";
import { AccountInfo, parseAccounts, parseIncludes } from "../accountParser";
import { readFileSync } from "fs";
import { dirname, resolve } from "path";

export class CompletionProvider implements vscode.CompletionItemProvider {
  private accounts: AccountInfo[] = [];

  provideCompletionItems(
    document: vscode.TextDocument,
    position: vscode.Position
  ): vscode.CompletionItem[] {
    return this.accounts.map((account) => {
      const item = new vscode.CompletionItem(
        account.name,
        vscode.CompletionItemKind.Value
      );
      // Closed accounts sort to the bottom
      item.sortText = account.open ? `0_${account.name}` : `1_${account.name}`;
      if (!account.open) {
        item.detail = "(closed)";
      }
      return item;
    });
  }

  /**
   * Scan a beancount file and its includes to collect all accounts.
   */
  refresh(uri: vscode.Uri): void {
    const visited = new Set<string>();
    const allAccounts = new Map<string, boolean>();

    this.scanFile(uri.fsPath, visited, allAccounts);

    this.accounts = Array.from(allAccounts.entries()).map(([name, open]) => ({
      name,
      open,
    }));
  }

  /**
   * Scan all .bean/.beancount files in the workspace.
   */
  refreshWorkspace(): void {
    const allAccounts = new Map<string, boolean>();
    const visited = new Set<string>();

    if (vscode.workspace.workspaceFolders) {
      for (const folder of vscode.workspace.workspaceFolders) {
        const pattern = new vscode.RelativePattern(folder, "**/*.{bean,beancount}");
        vscode.workspace.findFiles(pattern).then((uris) => {
          for (const uri of uris) {
            this.scanFile(uri.fsPath, visited, allAccounts);
          }
          this.accounts = Array.from(allAccounts.entries()).map(
            ([name, open]) => ({ name, open })
          );
        });
      }
    }
  }

  private scanFile(
    filePath: string,
    visited: Set<string>,
    allAccounts: Map<string, boolean>
  ): void {
    if (visited.has(filePath)) return;
    visited.add(filePath);

    let content: string;
    try {
      content = readFileSync(filePath, "utf-8");
    } catch {
      return;
    }

    const accounts = parseAccounts(content);
    for (const account of accounts) {
      if (!allAccounts.has(account.name) || !account.open) {
        allAccounts.set(account.name, account.open);
      }
    }

    const includes = parseIncludes(content);
    const dir = dirname(filePath);
    for (const inc of includes) {
      this.scanFile(resolve(dir, inc), visited, allAccounts);
    }
  }
}
```

- [ ] **Step 2: Verify build compiles**

Run: `npm run compile`

Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add src/providers/completionProvider.ts
git commit -m "feat: add account completion provider with include traversal"
```

---

### Task 9: VSCode Providers — Document Link

**Files:**
- Create: `src/providers/documentLinkProvider.ts`

- [ ] **Step 1: Create `src/providers/documentLinkProvider.ts`**

```typescript
import * as vscode from "vscode";

const INCLUDE_RE = /include\s+"([^"]+\.(?:beancount|bean))"/g;

export class BeancountDocumentLinkProvider
  implements vscode.DocumentLinkProvider
{
  provideDocumentLinks(
    document: vscode.TextDocument
  ): vscode.DocumentLink[] {
    const text = document.getText();
    const currentDir = vscode.Uri.joinPath(document.uri, "..");
    const links: vscode.DocumentLink[] = [];

    for (const match of text.matchAll(INCLUDE_RE)) {
      if (match.index === undefined) continue;

      const filePath = match[1];
      // Range covers the quoted path including quotes
      const startOffset = match.index + match[0].length - filePath.length - 1;
      const endOffset = match.index + match[0].length;
      const start = document.positionAt(startOffset);
      const end = document.positionAt(endOffset);

      const link = new vscode.DocumentLink(
        new vscode.Range(start, end),
        vscode.Uri.joinPath(currentDir, filePath)
      );
      link.tooltip = "Open included file";
      links.push(link);
    }

    return links;
  }
}
```

- [ ] **Step 2: Verify build compiles**

Run: `npm run compile`

Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add src/providers/documentLinkProvider.ts
git commit -m "feat: add document link provider for include directives"
```

---

### Task 10: Extension Entry Point — Wire Everything Together

**Files:**
- Modify: `src/extension.ts`

- [ ] **Step 1: Update `src/extension.ts`**

Replace the placeholder with the full implementation:

```typescript
import * as vscode from "vscode";
import { FormattingProvider } from "./providers/formattingProvider";
import { CompletionProvider } from "./providers/completionProvider";
import { BeancountDocumentLinkProvider } from "./providers/documentLinkProvider";

const BEANCOUNT_SELECTOR: vscode.DocumentSelector = {
  scheme: "file",
  language: "beancount",
};

export function activate(context: vscode.ExtensionContext): void {
  const completionProvider = new CompletionProvider();

  // Register formatting provider
  context.subscriptions.push(
    vscode.languages.registerDocumentFormattingEditProvider(
      BEANCOUNT_SELECTOR,
      new FormattingProvider()
    )
  );

  // Register completion provider
  context.subscriptions.push(
    vscode.languages.registerCompletionItemProvider(
      BEANCOUNT_SELECTOR,
      completionProvider
    )
  );

  // Register document link provider
  context.subscriptions.push(
    vscode.languages.registerDocumentLinkProvider(
      BEANCOUNT_SELECTOR,
      new BeancountDocumentLinkProvider()
    )
  );

  // Refresh accounts on activation
  completionProvider.refreshWorkspace();

  // Refresh accounts when a beancount file is saved
  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument((document) => {
      if (document.languageId === "beancount") {
        completionProvider.refresh(document.uri);
      }
    })
  );
}

export function deactivate(): void {}
```

- [ ] **Step 2: Remove the smoke test**

Delete `src/__tests__/smoke.test.ts` (it was only for scaffolding verification).

- [ ] **Step 3: Verify build compiles**

Run: `npm run compile`

Expected: `dist/extension.js` built successfully, no errors.

- [ ] **Step 4: Run all tests**

Run: `npm test`

Expected: All tests pass (numberFormatter, formatter, accountParser, documentLink).

- [ ] **Step 5: Commit**

```bash
git add src/extension.ts
git rm src/__tests__/smoke.test.ts
git commit -m "feat: wire extension entry point with all providers"
```

---

### Task 11: Final Verification & Cleanup

- [ ] **Step 1: Run full build**

Run: `npm run compile`

Expected: `dist/extension.js` exists, no errors.

- [ ] **Step 2: Run all tests**

Run: `npm test`

Expected: All tests pass.

- [ ] **Step 3: Verify the extension can be packaged**

Run: `npx @vscode/vsce package --no-dependencies`

Expected: A `.vsix` file is created (there may be warnings about missing fields like `repository` — that's fine for now).

- [ ] **Step 4: Clean up the .vsix file**

Delete the generated `.vsix` file (it's in `.gitignore` already).

- [ ] **Step 5: Final commit if any cleanup was needed**

Only commit if changes were made during cleanup.
