import { GithubOutlined } from "@ant-design/icons";
import { Button, Flex, Modal, Select, Tooltip, Typography } from "antd";
import { createContext, useContext, useState } from "react";
import { useSendFeedbackToFactoryMutation } from "../../hooks/brickchat-hooks";
import {
  BrickchatFeedback,
  FACTORY_REPOS,
  FactoryRepo,
  FactoryStatus,
} from "../../types/brickchat-feedback";
import {
  FactoryAccountSelect,
  FactoryActions,
  FactoryStageTag,
} from "./factory-status";

// Factory status by feedback id, polled once for the whole table
export const FactoryStatusContext = createContext<
  Record<string, FactoryStatus> | undefined
>(undefined);

// why the feedback can't be sent yet, if it can't
const blockedReason = (feedback: BrickchatFeedback) => {
  if (!feedback.assessment?.confirmedAt) {
    return "Confirm the assessment first";
  }
  if (feedback.assessment.rootCause === "not-an-issue") {
    return "Assessment says this is not an issue";
  }
  return null;
};

// Files the feedback as a GitHub issue and starts Claude on it. Once it's sent,
// shows where it is and the next step.
export function SendToFactoryButton({
  feedback,
  compact = false,
}: {
  feedback: BrickchatFeedback;
  compact?: boolean;
}) {
  const sendToFactory = useSendFeedbackToFactoryMutation();
  const [open, setOpen] = useState(false);
  const [repo, setRepo] = useState<FactoryRepo>("livinzy-homes-services");
  const [account, setAccount] = useState<string>();

  const statuses = useContext(FactoryStatusContext);
  const issue = feedback.githubIssue;
  if (issue) {
    const status = statuses?.[feedback._id];
    return (
      <Flex wrap gap={4} align="center">
        <FactoryStageTag
          status={status}
          issueRef={`${issue.repo}#${issue.number}`}
          issueUrl={issue.url}
          compact={compact}
        />
        {issue.runner === "claude" && <FactoryActions status={status} />}
      </Flex>
    );
  }

  const reason = blockedReason(feedback);
  // in the table, rows that can't be sent stay quiet instead of showing a
  // column of disabled buttons
  if (compact && reason) {
    return (
      <Tooltip title={reason}>
        <Typography.Text type="secondary">—</Typography.Text>
      </Tooltip>
    );
  }
  const button = compact ? (
    <Button size="small" icon={<GithubOutlined />} onClick={() => setOpen(true)}>
      Send
    </Button>
  ) : (
    <Button
      icon={<GithubOutlined />}
      disabled={!!reason}
      onClick={() => setOpen(true)}
    >
      Send to Factory
    </Button>
  );

  return (
    <>
      <Tooltip title={reason ?? "Send to Factory"}>{button}</Tooltip>
      <Modal
        title="Send to Factory"
        open={open}
        okText="Send and investigate"
        okButtonProps={{ disabled: !account }}
        confirmLoading={sendToFactory.isPending}
        onCancel={() => setOpen(false)}
        onOk={() =>
          sendToFactory
            .mutateAsync({ id: feedback._id, repo, account: account! })
            .then(() => setOpen(false))
            // errors are toasted by the mutation
            .catch(() => {})
        }
        destroyOnClose
      >
        <Flex vertical gap={12}>
          <Typography.Text>
            Opens a GitHub issue with this feedback and the confirmed
            assessment. Claude investigates and writes a plan. It only changes
            code after you approve the fix.
          </Typography.Text>
          <Flex vertical gap={4}>
            <Typography.Text strong>Run on</Typography.Text>
            <FactoryAccountSelect value={account} onChange={setAccount} />
          </Flex>
          <Flex vertical gap={4}>
            <Typography.Text strong>Likely repo</Typography.Text>
            <Select
              value={repo}
              onChange={setRepo}
              options={FACTORY_REPOS.map((r) => ({ value: r, label: r }))}
            />
            <Typography.Text type="secondary">
              Only a starting point. Claude can change all three.
            </Typography.Text>
          </Flex>
        </Flex>
      </Modal>
    </>
  );
}
