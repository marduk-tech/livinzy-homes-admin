import { GithubOutlined } from "@ant-design/icons";
import { Button, Flex, Input, Modal, Select, Tag, Tooltip, Typography } from "antd";
import { useState } from "react";
import {
  useFactoryAccounts,
  useStartFactoryRunMutation,
} from "../../hooks/factory-hooks";
import { FactoryStage, FactoryStatus } from "../../types/brickchat-feedback";
import { BRICKFI_LOGGER_PATHS } from "./brickfi-logger-paths";

const STAGE_TAGS: Record<FactoryStage, { label: string; color: string }> = {
  "not-started": { label: "Not started", color: "default" },
  investigating: { label: "Investigating", color: "processing" },
  "plan-ready": { label: "Plan ready", color: "gold" },
  "needs-input": { label: "Needs your input", color: "volcano" },
  fixing: { label: "Fixing", color: "processing" },
  "prompt-review": { label: "Approve prompt", color: "gold" },
  "pr-open": { label: "PR open", color: "purple" },
  done: { label: "Done", color: "green" },
  failed: { label: "Failed", color: "red" },
  closed: { label: "Closed", color: "default" },
  triaging: { label: "Triaging", color: "blue" },
  "in-progress": { label: "In progress", color: "processing" },
  unknown: { label: "Status unavailable", color: "default" },
};

const stageTooltip = (status: FactoryStatus) => {
  const prs = status.pullRequests ?? [];
  switch (status.stage) {
    case "plan-ready":
      return "Read Claude's plan, then approve the fix";
    case "needs-input":
      return "There are questions for you on the GitHub issue";
    case "failed":
      return status.error ?? "Claude couldn't finish. See the GitHub issue.";
    case "prompt-review":
      return "Claude drafted a prompt change. Approve it to make it live";
    case "pr-open":
    case "done":
      return prs.map((pr) => `${pr.repo}#${pr.number} (${pr.state})`).join(", ");
    case "unknown":
      return status.error ?? "Couldn't read the GitHub issue";
    default:
      return undefined;
  }
};

// Where a click on the tag goes: a prompt change to approve, the PR once
// there is one, then whatever Claude last wrote, otherwise the issue
const stageLink = (status: FactoryStatus | undefined, issueUrl: string) => {
  if (status?.stage === "prompt-review" && status.promptRevision) {
    return BRICKFI_LOGGER_PATHS.revision(status.promptRevision.id);
  }
  // a PR from an earlier round shouldn't hide the new plan
  const prs =
    status?.stage === "pr-open" || status?.stage === "done"
      ? (status.pullRequests ?? [])
      : [];
  const pr =
    prs.find((p) => p.state === "open") ??
    prs.find((p) => p.state === "merged");
  return pr?.url ?? status?.resultUrl ?? status?.triageCommentUrl ?? issueUrl;
};

export function FactoryStageTag({
  status,
  issueRef,
  issueUrl,
  compact = false,
}: {
  status?: FactoryStatus;
  issueRef: string;
  issueUrl: string;
  compact?: boolean;
}) {
  const stage = status && STAGE_TAGS[status.stage];
  const pr = status?.pullRequests?.find((p) => p.state === "open");
  const tooltip = status && stageTooltip(status);
  return (
    <Tooltip title={tooltip ? `${issueRef} · ${tooltip}` : issueRef}>
      <Tag
        icon={<GithubOutlined />}
        color={stage?.color ?? "geekblue"}
        style={{ cursor: "pointer", marginInlineEnd: 0 }}
        onClick={() =>
          window.open(stageLink(status, issueUrl), "_blank", "noopener")
        }
      >
        {/* the column keeps it short; the issue number is in the tooltip */}
        {compact && stage ? stage.label : issueRef.replace(/^.*#/, "#")}
        {!compact && stage && ` · ${stage.label}`}
        {pr && ` #${pr.number}`}
      </Tag>
    </Tooltip>
  );
}

// "Run on" picker - accounts without a token yet are listed but disabled
export function FactoryAccountSelect({
  value,
  onChange,
}: {
  value?: string;
  onChange?: (id: string) => void;
}) {
  const { data: accounts, isLoading } = useFactoryAccounts();
  return (
    <Select
      value={value}
      onChange={onChange}
      loading={isLoading}
      placeholder="Pick an account"
      options={accounts?.map(({ id, name, ready }) => ({
        value: id,
        label: ready ? name : `${name} (not set up)`,
        disabled: !ready,
      }))}
    />
  );
}

// The next step for an issue: approve the plan, answer questions or try again
export function FactoryActions({ status }: { status?: FactoryStatus }) {
  const { data: accounts } = useFactoryAccounts();
  const startRun = useStartFactoryRunMutation();
  const [mode, setMode] = useState<"investigate" | "fix" | null>(null);
  const [account, setAccount] = useState<string>();
  const [answer, setAnswer] = useState("");

  if (!status?.issueNumber) return null;
  const { stage, issueNumber, planCommentUrl, sessionUrl } = status;
  const canFix =
    !!planCommentUrl && (stage === "plan-ready" || stage === "failed");
  const canInvestigate = [
    "not-started",
    "plan-ready",
    "needs-input",
    "failed",
  ].includes(stage);

  const openModal = (next: "investigate" | "fix") => {
    // same account as last time, if it can still run
    const usable = accounts?.filter((a) => a.ready) ?? [];
    setAccount((usable.find((a) => a.id === status.account) ?? usable[0])?.id);
    setAnswer("");
    setMode(next);
  };

  return (
    <Flex wrap gap={4} align="center">
      {canFix && (
        <Button size="small" type="primary" onClick={() => openModal("fix")}>
          Approve fix
        </Button>
      )}
      {status.promptRevision?.status === "draft" && (
        <Button
          size="small"
          type="primary"
          href={BRICKFI_LOGGER_PATHS.revision(status.promptRevision.id)}
          target="_blank"
        >
          Review prompt
        </Button>
      )}
      {canInvestigate && (
        <Button
          size="small"
          type={stage === "not-started" ? "primary" : "default"}
          onClick={() => openModal("investigate")}
        >
          {stage === "needs-input"
            ? "Answer"
            : stage === "not-started"
              ? "Send to Claude"
              : "Run again"}
        </Button>
      )}
      {sessionUrl && (
        <Tooltip title="Opens for the account that ran it, or if they shared it">
          <Button
            size="small"
            type="link"
            href={sessionUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Session
          </Button>
        </Tooltip>
      )}
      <Modal
        title={
          mode === "fix"
            ? `Approve the fix for #${issueNumber}`
            : `Investigate #${issueNumber}`
        }
        open={!!mode}
        okText={mode === "fix" ? "Approve and start" : "Start"}
        okButtonProps={{ disabled: !account }}
        confirmLoading={startRun.isPending}
        onCancel={() => setMode(null)}
        onOk={() =>
          startRun
            .mutateAsync({
              issueNumber,
              mode: mode!,
              account: account!,
              answer: answer.trim() || undefined,
            })
            .then(() => setMode(null))
            // errors are toasted by the mutation
            .catch(() => {})
        }
      >
        <Flex vertical gap={12}>
          {mode === "fix" ? (
            <Typography.Text>
              Claude follows{" "}
              <a href={planCommentUrl} target="_blank" rel="noopener noreferrer">
                this plan
              </a>{" "}
              and opens a PR into dev. Nothing is merged until you merge it.
            </Typography.Text>
          ) : (
            <Flex vertical gap={4}>
              <Typography.Text strong>
                Answers or extra details (optional)
              </Typography.Text>
              <Input.TextArea
                rows={4}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
              />
            </Flex>
          )}
          <Flex vertical gap={4}>
            <Typography.Text strong>Run on</Typography.Text>
            <FactoryAccountSelect value={account} onChange={setAccount} />
          </Flex>
        </Flex>
      </Modal>
    </Flex>
  );
}
