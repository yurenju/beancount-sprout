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
