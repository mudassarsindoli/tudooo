import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { itemId, parseComments } from "./parser";

describe("parseComments", () => {
  it("finds single-line PLAN, FIX, WORKAROUND, and CRITICAL comments", () => {
    const source = [
      "const x = 1; // PLAN: wire this up",
      "# FIX broken on windows",
      "/* WORKAROUND: temporary workaround */",
      "-- CRITICAL investigate later",
    ].join("\n");

    const found = parseComments(source);
    assert.equal(found.length, 4);
    assert.deepEqual(
      found.map((item) => item.kind),
      ["PLAN", "FIX", "WORKAROUND", "CRITICAL"],
    );
    assert.equal(found[0].text, "wire this up");
    assert.equal(found[0].line, 1);
    assert.equal(found[1].text, "broken on windows");
    assert.equal(found[2].text, "temporary workaround");
    assert.equal(found[3].line, 4);
  });

  it("is case-insensitive and accepts missing separators", () => {
    const found = parseComments("plan ship it\nFix\nworkaround\ncritical:");
    assert.deepEqual(
      found.map((item) => ({ kind: item.kind, text: item.text })),
      [
        { kind: "PLAN", text: "ship it" },
        { kind: "FIX", text: "" },
        { kind: "WORKAROUND", text: "" },
        { kind: "CRITICAL", text: "" },
      ],
    );
  });

  it("does not match keywords inside other words", () => {
    const found = parseComments(
      "const planet = 1;\nconst fixture = 2;\nconst workarounds = 3;\nconst criticality = 4;",
    );
    assert.equal(found.length, 0);
  });

  it("records 1-based line numbers and the column of the keyword", () => {
    const found = parseComments("alpha\n    // PLAN: later");
    assert.equal(found.length, 1);
    assert.equal(found[0].line, 2);
    assert.ok(found[0].column >= 0);
    assert.match("    // PLAN: later".slice(found[0].column), /^PLAN/i);
  });

  it("builds a stable item id", () => {
    assert.equal(itemId("file:///a.ts", 12, "PLAN", "later"), "file:///a.ts:12:PLAN:later");
  });
});
