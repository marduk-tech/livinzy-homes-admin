import { ChangesetRowResult, ChangesetStatus } from "../../types/data-agent";

export const STATUS_COLOR: Record<ChangesetStatus, string> = {
  proposed: "blue",
  applying: "orange",
  applied: "green",
  "partially-applied": "gold",
  failed: "red",
  rejected: "default",
};

export const RESULT_COLOR: Record<ChangesetRowResult, string> = {
  pending: "default",
  applied: "green",
  excluded: "default",
  conflict: "orange",
  failed: "red",
  rejected: "default",
};
