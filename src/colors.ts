import type { CommentKind } from "./types";

export const KIND_COLOR_IDS: Record<CommentKind, string> = {
  PLAN: "tudooo.planForeground",
  FIX: "tudooo.fixForeground",
  WORKAROUND: "tudooo.workaroundForeground",
  CRITICAL: "tudooo.criticalForeground",
};

export const DEPLOY_BLOCKING_KINDS: readonly CommentKind[] = ["FIX", "CRITICAL"];
