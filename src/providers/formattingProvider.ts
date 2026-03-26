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
