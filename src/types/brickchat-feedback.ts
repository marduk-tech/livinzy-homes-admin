import { BrickchatRevisionStatus } from "./brickchat-revision";

export type BrickchatFeedbackStatus =
  | "new"
  | "in-progress"
  | "completed"
  | "verified"
  | "wont-fix";

// Statuses that close out a feedback note and so can carry a resolutionComment.
export const RESOLVED_BRICKCHAT_FEEDBACK_STATUSES: BrickchatFeedbackStatus[] = [
  "wont-fix",
  "completed",
  "verified",
];

export const BRICKCHAT_FEEDBACK_STATUS_OPTIONS: {
  value: BrickchatFeedbackStatus;
  label: string;
}[] = [
  { value: "new", label: "New" },
  { value: "in-progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "verified", label: "Verified" },
  { value: "wont-fix", label: "Wont Fix" },
];

// 1-5, same scale as rating in brickchat-feedback.model.js (backend)
export type BrickchatFeedbackRating = 1 | 2 | 3 | 4 | 5;

export const BRICKCHAT_FEEDBACK_RATING_OPTIONS: {
  value: BrickchatFeedbackRating;
  label: string;
}[] = [
  { value: 1, label: "Bad" },
  { value: 2, label: "Needs work" },
  { value: 3, label: "Satisfactory" },
  { value: 4, label: "Good" },
  { value: 5, label: "Awesome" },
];

export type BrickchatFeedbackCategory =
  | "wrong-intent"
  | "wrong-data"
  | "hallucination"
  | "missing-info"
  | "wrong-project"
  | "too-long"
  | "tone"
  | "other";

export const BRICKCHAT_FEEDBACK_CATEGORY_OPTIONS: {
  value: BrickchatFeedbackCategory;
  label: string;
}[] = [
  { value: "wrong-intent", label: "Wrong Intent" },
  { value: "wrong-project", label: "Wrong Project" },
  { value: "wrong-data", label: "Wrong Data" },
  { value: "hallucination", label: "Hallucination" },
  { value: "missing-info", label: "Missing Info" },
  { value: "too-long", label: "Too Long" },
  { value: "tone", label: "Tone" },
  { value: "other", label: "Other" },
];

export type BrickchatFeedbackRootCause =
  | "prompt"
  | "data"
  | "retrieval"
  | "code"
  | "not-an-issue"
  | "unclear";

export const BRICKCHAT_FEEDBACK_ROOT_CAUSE_OPTIONS: {
  value: BrickchatFeedbackRootCause;
  label: string;
}[] = [
  { value: "prompt", label: "Prompt" },
  { value: "data", label: "Data" },
  { value: "retrieval", label: "Retrieval" },
  { value: "code", label: "Code" },
  { value: "not-an-issue", label: "Not an issue" },
  { value: "unclear", label: "Unclear" },
];

// Copied from the turn's log + LangSmith planner run when feedback is
// submitted, so the case can be replayed later.
export interface BrickchatFeedbackSnapshot {
  plannerInput?: unknown;
  query?: string;
  updatedQuery?: string;
  intent?: Record<string, unknown>;
  plan?: Record<string, unknown>;
  outcome?: string;
  answer?: string;
  promptVersions?: Record<string, number | "default">;
  // what couldn't be captured and why (e.g. an expired LangSmith trace)
  captureErrors?: string[];
  capturedAt?: string;
}

// Drafted by LLM triage, then confirmed by a reviewer.
export interface BrickchatFeedbackAssessment {
  rootCause?: BrickchatFeedbackRootCause;
  blocks?: string[];
  expected?: string;
  checks?: Record<string, unknown>;
  question?: string;
  draftedBy?: "llm" | "reviewer";
  draftedAt?: string;
  confirmedBy?: string;
  confirmedAt?: string;
}

// repos Factory can change - picking one only tells it where to look first
export const FACTORY_REPOS = [
  "livinzy-homes-services",
  "livinzy-homes-admin",
  "brickfi-app",
] as const;
export type FactoryRepo = (typeof FACTORY_REPOS)[number];

export interface BrickchatFeedbackGithubIssue {
  repo: string;
  number: number;
  url: string;
  createdAt: string;
  createdBy?: string;
  // missing on issues Mastra Factory worked on
  runner?: "claude";
}

// Where Factory is with a sent feedback, read from its GitHub issue
export type FactoryStage =
  | "not-started"
  | "investigating"
  | "plan-ready"
  | "fixing"
  | "prompt-review"
  | "failed"
  // only on issues Mastra Factory worked on
  | "triaging"
  | "needs-input"
  | "in-progress"
  | "pr-open"
  | "done"
  | "closed"
  | "unknown";

export interface FactoryPullRequest {
  repo: string;
  number: number;
  url: string;
  title: string;
  state: "open" | "closed" | "merged";
}

export interface FactoryStatus {
  stage: FactoryStage;
  issueUrl?: string;
  issueState?: "open" | "closed";
  closedReason?: string;
  triageCommentUrl?: string;
  issueNumber?: number;
  // the claude.ai account of the latest run
  account?: string;
  // Claude's latest plan, questions or fix summary
  resultUrl?: string;
  planCommentUrl?: string;
  // the latest run's claude.ai session
  sessionUrl?: string;
  pullRequests?: FactoryPullRequest[];
  // the prompt change Claude drafted, if the fix needed one
  promptRevision?: { id: string; status: BrickchatRevisionStatus; url: string };
  checkedAt?: string;
  // the server just marked the feedback completed (its fix merged)
  feedbackUpdated?: boolean;
  error?: string;
}

// a claude.ai account runs can go to
export interface FactoryAccount {
  id: string;
  name: string;
  ready: boolean;
}

// work sent from the New task form instead of from feedback
export interface FactoryTask {
  number: number;
  title: string;
  url: string;
  createdAt: string;
  status: FactoryStatus;
}

export interface BrickchatFeedback {
  _id: string;
  threadId: string;
  // absent for thread-level feedback
  turnId?: string;
  userId: string;
  // "llm-judge" = raised by the thread judge
  source?: "user" | "reviewer" | "llm-judge";
  rating?: BrickchatFeedbackRating;
  category?: BrickchatFeedbackCategory;
  // optional - a rating or category alone is valid feedback
  text?: string;
  imageUrls?: string[];
  snapshot?: BrickchatFeedbackSnapshot;
  assessment?: BrickchatFeedbackAssessment;
  revisionIds?: string[];
  status?: BrickchatFeedbackStatus;
  resolutionComment?: string;
  // issue filed for Factory, once sent
  githubIssue?: BrickchatFeedbackGithubIssue;
  createdAt: string;
  updatedAt: string;
}
