# tudooo

### Find forgotten TODOs before they become permanent.

**tudooo** is a lightweight, local-first VS Code extension that finds `PLAN`, `FIX`, `WORKAROUND`, and `CRITICAL` comments across your workspace and organizes them in one simple sidebar.

No AI. No accounts. No backend. Just a better way to keep track of unfinished work.

---

## The Problem

You leave a quick reminder in your code.

```ts
// PLAN: Add retry logic for failed payments

// FIX: Handle expired sessions

// WORKAROUND: Temporary workaround for legacy API
```

You move on to the next task. A week passes. Then a month.

Those comments are still there.

**tudooo brings them back into view.**

## Features

- **Workspace scanning** — Find PLAN comments across your project.
- **Four comment types** — Track `PLAN`, `FIX`, `WORKAROUND`, and `CRITICAL`.
- **Color-coded comments** — Each type is highlighted right in the editor (yellow `PLAN`, aqua `FIX`, blue `WORKAROUND`, red `CRITICAL`), and the sidebar icons match.
- **Native VS Code sidebar** — Browse comments grouped by file, shown by file name with the full path and a per-type breakdown on hover.
- **Per-file breakdown** — Each file entry in the sidebar shows how many of each comment type it contains.
- **Deploy-readiness status** — A status row at the top of the sidebar tells you at a glance whether you're good to deploy, based on outstanding `FIX`/`CRITICAL` comments.
- **Jump to code** — Click any item to open the exact file and line, with the line briefly highlighted.
- **Age tracking** — See how long comments have been sitting around, using Git history when available.
- **Quick filtering** — Focus on one type of comment at a time.
- **Smart exclusions** — Skip common dependency folders, build outputs, lockfiles, and binary files.
- **Local-first by design** — No AI, network requests, telemetry, backend, or database.

## How It Works

**1. Write comments as usual.**

```ts
// PLAN: Add pagination
// FIX: Handle duplicate transactions
// WORKAROUND: Remove after API migration
```

**2. Open the TODO Tracker sidebar.**

tudooo scans your workspace and groups matching comments by file, with a status row at the top showing total counts per type and whether you're good to deploy.

**3. Find what needs attention.**

Review comment text, line numbers, and age. Hover a file to see its full path and comment breakdown. Filter by type to focus on the most important issues.

**4. Jump straight to the code.**

Click an item to open its source location; the line is briefly highlighted.

## Example

```text
TODO Tracker
│
├── ⚠ Not ready to deploy      PLAN 1 · FIX 1 · WORKAROUND 1 · CRITICAL 1
│
├── payment.ts                  PLAN 1
│   └── PLAN        Add retry logic      · 2 days
├── auth.ts                     FIX 1
│   └── FIX          Handle expired token · 14 days
├── legacy.ts                   WORKAROUND 1
│   └── WORKAROUND   Remove old API       · 47 days
└── user.test.ts                CRITICAL 1
    └── CRITICAL     Add missing test     · 103 days
```

Files are listed by name (hover one to see its full path and type breakdown); the status row at the top reflects the whole workspace, independent of any active filter.

_Illustrative example. Actual results depend on your workspace._

## Installation

### Option 1: Install from a VSIX

Download the `.vsix` package from the project's GitHub Releases page, then run:

```bash
code --install-extension tudooo-0.1.0.vsix
```

Alternatively, in VS Code, open **Extensions → `...` → Install from VSIX...** and select the downloaded file.

### Option 2: Run from source

Clone the repository and open it in VS Code or Cursor.

```bash
npm install
npm run compile
```

Press **F5** to launch the Extension Development Host.

### Package the extension

```bash
npm install
npm run compile
npm run package
```

This produces a `.vsix` package if the packaging script and required tooling are configured.

## Color coding

| Type          | Color  |
| ------------- | ------ |
| `PLAN`        | Yellow |
| `FIX`         | Aqua   |
| `WORKAROUND`  | Blue   |
| `CRITICAL`    | Red    |

These colors highlight the keyword directly in the editor and tint the matching icon in the sidebar. Each color is a VS Code theme color (`tudooo.planForeground`, `tudooo.fixForeground`, `tudooo.workaroundForeground`, `tudooo.criticalForeground`), so you can override it from your theme or `workbench.colorCustomizations`.

## Deploy-readiness status

The status row at the top of the sidebar flags the workspace as **"Good to deploy"** or **"Not ready to deploy"** based on outstanding `FIX` and `CRITICAL` comments — the two types that typically mark real bugs rather than nice-to-haves. `PLAN` and `WORKAROUND` are shown for visibility but don't block the status.

## Commands

| Command                   | Description              |
| ------------------------- | ------------------------ |
| `tudooo: Refresh`         | Refresh the comment list |
| `tudooo: Scan Workspace`  | Scan the workspace again |
| `tudooo: Filter comments` | Filter by comment type   |

## Privacy

Your code stays on your machine.

- No source code uploads.
- No AI processing.
- No external API calls.
- No telemetry.
- No account required.

Git history is read locally when available to estimate comment age.

## Configuration

| Setting              |   Default | Description                                 |
| -------------------- | --------: | ------------------------------------------- |
| `tudooo.maxFileSize` | `1048576` | Maximum file size to scan, in bytes (1 MB). |

## Limitations

- Detection uses keyword matching, not a language-aware parser. Matching text inside strings may also appear.
- Git-based age information may be unavailable for untracked files or unsupported Git setups.
- Large workspaces may take longer to scan.
- Hidden items can reappear if their identifying file, line, type, or text changes.
- Only `PLAN`, `FIX`, `WORKAROUND`, and `CRITICAL` are tracked by default.

## Development

```bash
npm install
npm run compile
npm run watch
npm test
npm run package
```

Run tests and launch the Extension Development Host to verify changes locally.

## Contributing

Found a bug or have an improvement in mind?

Open an issue or submit a pull request. Keep changes focused, lightweight, and consistent with VS Code's native experience.

## License

MIT

---

**Less forgotten work. Cleaner projects. One small extension.**

If tudooo helps you keep your codebase organized, give the repository a star.
