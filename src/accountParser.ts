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
