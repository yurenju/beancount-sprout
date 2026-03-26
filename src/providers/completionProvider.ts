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
    // Lazy scan: if no accounts loaded yet, scan the current file
    if (this.accounts.length === 0) {
      this.refresh(document.uri);
    }

    return this.accounts.map((account) => {
      const item = new vscode.CompletionItem(
        account.name,
        vscode.CompletionItemKind.Value
      );
      item.sortText = account.open ? `0_${account.name}` : `1_${account.name}`;
      if (!account.open) {
        item.detail = "(closed)";
      }
      return item;
    });
  }

  refresh(uri: vscode.Uri): void {
    const visited = new Set<string>();
    const allAccounts = new Map<string, boolean>();
    this.scanFile(uri.fsPath, visited, allAccounts);
    this.accounts = Array.from(allAccounts.entries()).map(([name, open]) => ({
      name,
      open,
    }));
  }

  async refreshWorkspace(): Promise<void> {
    const allAccounts = new Map<string, boolean>();
    const visited = new Set<string>();

    if (vscode.workspace.workspaceFolders) {
      for (const folder of vscode.workspace.workspaceFolders) {
        const pattern = new vscode.RelativePattern(folder, "**/*.{bean,beancount}");
        const uris = await vscode.workspace.findFiles(pattern);
        for (const uri of uris) {
          this.scanFile(uri.fsPath, visited, allAccounts);
        }
      }
    }

    this.accounts = Array.from(allAccounts.entries()).map(
      ([name, open]) => ({ name, open })
    );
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
