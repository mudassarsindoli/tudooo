import * as vscode from "vscode";
import { DEPLOY_BLOCKING_KINDS, KIND_COLOR_IDS } from "./colors";
import { HiddenStore } from "./hiddenStore";
import { scanWorkspace } from "./scanner";
import { COMMENT_KINDS, type CommentKind, type FilterKind, type ScanResult, type TodoItem } from "./types";

function countByKind(items: readonly TodoItem[]): Record<CommentKind, number> {
  const counts: Record<CommentKind, number> = { PLAN: 0, FIX: 0, WORKAROUND: 0, CRITICAL: 0 };
  for (const item of items) {
    counts[item.kind] += 1;
  }
  return counts;
}

function formatCounts(counts: Record<CommentKind, number>, omitZero: boolean): string {
  const kinds = omitZero ? COMMENT_KINDS.filter((kind) => counts[kind] > 0) : COMMENT_KINDS;
  return kinds.map((kind) => `${kind} ${counts[kind]}`).join(" · ");
}

export class StatusNode extends vscode.TreeItem {
  public constructor(result: ScanResult) {
    const blockers = DEPLOY_BLOCKING_KINDS.reduce(
      (sum, kind) => sum + result.counts[kind],
      0,
    );
    const ready = blockers === 0;

    super(ready ? "Good to deploy" : "Not ready to deploy", vscode.TreeItemCollapsibleState.None);
    this.contextValue = "tudoooStatus";
    this.description = formatCounts(result.counts, false);
    this.tooltip = ready
      ? "No outstanding FIX or CRITICAL comments."
      : `${blockers} outstanding FIX/CRITICAL comment${blockers === 1 ? "" : "s"} blocking deploy.`;
    this.iconPath = new vscode.ThemeIcon(
      ready ? "pass-filled" : "error",
      new vscode.ThemeColor(ready ? "charts.green" : "charts.red"),
    );
  }
}

const KIND_PURPOSES: Record<CommentKind, string> = {
  PLAN: "Planned work — not urgent",
  FIX: "Known bug — needs fixing",
  WORKAROUND: "Workaround — revisit when possible",
  CRITICAL: "Critical issue — blocks deploy",
};

export class LegendNode extends vscode.TreeItem {
  public constructor() {
    super("Comment Types", vscode.TreeItemCollapsibleState.Collapsed);
    this.contextValue = "tudoooLegend";
    this.iconPath = new vscode.ThemeIcon("symbol-color");
    this.tooltip = "What each comment type means";
  }
}

export class LegendItemNode extends vscode.TreeItem {
  public constructor(public readonly kind: CommentKind) {
    super(kind, vscode.TreeItemCollapsibleState.None);
    this.contextValue = "tudoooLegendItem";
    this.description = KIND_PURPOSES[kind];
    this.tooltip = KIND_PURPOSES[kind];
    this.iconPath = iconForKind(kind);
  }
}

export class FileNode extends vscode.TreeItem {
  public constructor(
    public readonly relativePath: string,
    public readonly fileUri: vscode.Uri,
    public readonly fileUriString: string,
    items: readonly TodoItem[],
  ) {
    const fileName = relativePath.split(/[/\\]/).pop() ?? relativePath;
    super(fileName, vscode.TreeItemCollapsibleState.Expanded);
    this.contextValue = "todoFile";
    this.resourceUri = fileUri;
    this.description = formatCounts(countByKind(items), true);
    this.iconPath = vscode.ThemeIcon.File;
    this.tooltip = `${relativePath}\n${formatCounts(countByKind(items), true)}`;
  }
}

export class ItemNode extends vscode.TreeItem {
  public constructor(public readonly todo: TodoItem) {
    const label = todo.text.length > 0 ? todo.text : todo.kind;
    super(label, vscode.TreeItemCollapsibleState.None);
    this.contextValue = "todoItem";
    this.description = `${todo.kind} · L${todo.line} · ${todo.ageLabel}`;
    this.tooltip = `${todo.kind} in ${todo.relativePath}:${todo.line}\n${todo.text || "(no text)"}\n${todo.ageLabel}`;
    this.iconPath = iconForKind(todo.kind);
    this.command = {
      command: "tudooo.openItem",
      title: "Open",
      arguments: [vscode.Uri.parse(todo.uri), todo.line - 1, todo.column],
    };
  }
}

export type TodoNode = StatusNode | LegendNode | LegendItemNode | FileNode | ItemNode;

export class TodoTreeProvider implements vscode.TreeDataProvider<TodoNode> {
  private readonly emitter = new vscode.EventEmitter<TodoNode | undefined>();
  public readonly onDidChangeTreeData = this.emitter.event;

  private result: ScanResult = {
    groups: [],
    counts: { PLAN: 0, FIX: 0, WORKAROUND: 0, CRITICAL: 0 },
    total: 0,
  };
  private filter: FilterKind = "ALL";
  private scanning = false;

  public constructor(private readonly hidden: HiddenStore) {}

  public getFilter(): FilterKind {
    return this.filter;
  }

  public setFilter(filter: FilterKind): void {
    this.filter = filter;
    this.emitter.fire(undefined);
  }

  public getResult(): ScanResult {
    return this.result;
  }

  public isScanning(): boolean {
    return this.scanning;
  }

  public getTreeItem(element: TodoNode): vscode.TreeItem {
    return element;
  }

  public getChildren(element?: TodoNode): TodoNode[] {
    if (!element) {
      return [
        new StatusNode(this.result),
        new LegendNode(),
        ...this.visibleGroups().map(
          (group) =>
            new FileNode(
              group.relativePath,
              vscode.Uri.parse(group.uri),
              group.uri,
              group.items,
            ),
        ),
      ];
    }

    if (element instanceof LegendNode) {
      return COMMENT_KINDS.map((kind) => new LegendItemNode(kind));
    }

    if (element instanceof FileNode) {
      const group = this.visibleGroups().find((item) => item.uri === element.fileUriString);
      return group ? group.items.map((todo) => new ItemNode(todo)) : [];
    }

    return [];
  }

  public async scan(): Promise<void> {
    if (this.scanning) {
      return;
    }
    this.scanning = true;
    try {
      this.result = await scanWorkspace(this.hidden.getHidden());
      this.emitter.fire(undefined);
    } finally {
      this.scanning = false;
    }
  }

  public visibleCount(): number {
    return this.visibleGroups().reduce((sum, group) => sum + group.items.length, 0);
  }

  public summary(): string {
    const visible = this.visibleCount();
    const { counts } = this.result;
    const parts = [
      `${visible} shown`,
      `PLAN ${counts.PLAN}`,
      `FIX ${counts.FIX}`,
      `WORKAROUND ${counts.WORKAROUND}`,
      `CRITICAL ${counts.CRITICAL}`,
    ];
    if (this.filter !== "ALL") {
      parts.unshift(this.filter);
    }
    return parts.join(" · ");
  }

  private visibleGroups() {
    if (this.filter === "ALL") {
      return this.result.groups;
    }
    return this.result.groups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => item.kind === this.filter),
      }))
      .filter((group) => group.items.length > 0);
  }
}

function iconForKind(kind: TodoItem["kind"]): vscode.ThemeIcon {
  const color = new vscode.ThemeColor(KIND_COLOR_IDS[kind]);
  switch (kind) {
    case "PLAN":
      return new vscode.ThemeIcon("checklist", color);
    case "FIX":
      return new vscode.ThemeIcon("warning", color);
    case "WORKAROUND":
      return new vscode.ThemeIcon("tools", color);
    case "CRITICAL":
      return new vscode.ThemeIcon("error", color);
  }
}
