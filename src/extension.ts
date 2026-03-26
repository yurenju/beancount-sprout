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

  // Refresh accounts when a beancount file is saved or opened
  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument((document) => {
      if (document.languageId === "beancount") {
        completionProvider.refresh(document.uri);
      }
    })
  );

  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument((document) => {
      if (document.languageId === "beancount") {
        completionProvider.refresh(document.uri);
      }
    })
  );
}

export function deactivate(): void {}
