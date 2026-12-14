import * as vscode from "vscode";
import type { TodoNode, TodoTreeProvider } from "./treeProvider";
import { COMMENT_KINDS, type FilterKind } from "./types";

const HIGHLIGHT_DURATION_MS = 1200;

export function registerCommands(
  context: vscode.ExtensionContext,
  provider: TodoTreeProvider,
  treeView: vscode.TreeView<TodoNode>,
): void {
  const runScan = async (title: string): Promise<void> => {
    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Window,
        title,
      },
      async () => {
        await provider.scan();
        treeView.description = provider.summary();
        treeView.badge = {
          value: provider.visibleCount(),
          tooltip: provider.summary(),
        };
      },
    );
  };

  context.subscriptions.push(
    vscode.commands.registerCommand("tudooo.refresh", () =>
      runScan("tudooo: Refreshing"),
    ),
    vscode.commands.registerCommand("tudooo.scanWorkspace", () =>
      runScan("tudooo: Scanning workspace"),
    ),
    vscode.commands.registerCommand(
      "tudooo.openItem",
      async (uri: vscode.Uri, line: number, column: number) => {
        const document = await vscode.workspace.openTextDocument(uri);
        const editor = await vscode.window.showTextDocument(document, {
          preview: false,
        });

        const position = new vscode.Position(line, column);
        editor.selection = new vscode.Selection(position, position);
        editor.revealRange(
          new vscode.Range(position, position),
          vscode.TextEditorRevealType.InCenter,
        );

        const decorationType = vscode.window.createTextEditorDecorationType({
          isWholeLine: true,
          backgroundColor: new vscode.ThemeColor("editor.rangeHighlightBackground"),
        });
        editor.setDecorations(decorationType, [document.lineAt(line).range]);
        setTimeout(() => decorationType.dispose(), HIGHLIGHT_DURATION_MS);
      },
    ),
    vscode.commands.registerCommand("tudooo.filter", async () => {
      const picked = await vscode.window.showQuickPick(
        [
          {
            label: "All",
            description: "Show every tracked comment",
            filter: "ALL" as FilterKind,
          },
          ...COMMENT_KINDS.map((kind) => ({
            label: kind,
            description: `Show only ${kind} comments`,
            filter: kind as FilterKind,
          })),
        ],
        { title: "Filter TODO Tracker", placeHolder: "Choose a comment type" },
      );
      if (!picked) {
        return;
      }
      provider.setFilter(picked.filter);
      treeView.description = provider.summary();
      treeView.badge = {
        value: provider.visibleCount(),
        tooltip: provider.summary(),
      };
    }),
    provider.onDidChangeTreeData(() => {
      treeView.description = provider.summary();
      treeView.badge = {
        value: provider.visibleCount(),
        tooltip: provider.summary(),
      };
    }),
  );
}
