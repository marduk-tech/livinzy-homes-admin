export type ChangesetStatus =
  | "proposed"
  | "applying"
  | "applied"
  | "partially-applied"
  | "failed"
  | "rejected";

export type ChangesetRowResult =
  | "pending"
  | "applied"
  | "excluded"
  | "conflict"
  | "failed"
  | "rejected";

export interface ChangesetRow {
  _id: string;
  projectId: string;
  projectName?: string;
  field: string;
  oldValue: unknown;
  newValue: unknown;
  reason: string;
  evidence?: string;
  result: ChangesetRowResult;
  resultNote?: string;
}

export interface ChangesetRevert {
  _id: string;
  status: ChangesetStatus;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface Changeset {
  _id: string;
  title: string;
  summary?: string;
  proposedBy: string;
  status: ChangesetStatus;
  rows: ChangesetRow[];
  reviewedBy?: string;
  reviewedAt?: string;
  rejectReason?: string;
  undoOf?: string;
  undoOfTitle?: string | null;
  revert?: ChangesetRevert | null;
  createdAt: string;
}

export interface ChangesetSummary
  extends Omit<Changeset, "rows" | "summary" | "rejectReason"> {
  rowCount: number;
  projectCount: number;
  appliedCount: number;
}
