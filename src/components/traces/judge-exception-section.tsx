import { Alert, Button, Divider, Flex, Input, Tag, Typography } from "antd";
import { useState } from "react";
import {
  useCreatePromptDraftMutation,
  useGetBrickchatPrompts,
  useGetRevisions,
} from "../../hooks/brickchat-hooks";
import { BrickchatFeedback } from "../../types/brickchat-feedback";
import { RevisionDrawer } from "./revision-drawer";

// Must match the block key and limits in services' brickchat-v2/prompts
const EXCEPTIONS_KEY = "THREAD_JUDGE_EXCEPTIONS";
const MAX_RULE_CHARS = 400;

// For a finding the thread judge raised that is actually intended behaviour:
// adds a one-line rule the judge reads on every run, so it stops raising it.
// Saved as a draft revision linked to this feedback - nothing changes until
// it's activated, which also marks the feedback completed.
export function JudgeExceptionSection({
  feedback,
  reviewer,
}: {
  feedback: BrickchatFeedback;
  reviewer?: string;
}) {
  const { data: prompts } = useGetBrickchatPrompts();
  const revisions = useGetRevisions();
  const createDraft = useCreatePromptDraftMutation();
  const [rule, setRule] = useState("");
  const [revisionId, setRevisionId] = useState<string | null>(null);

  const block = prompts?.find((p) => p.key === EXCEPTIONS_KEY);
  const current = Array.isArray(block?.body) ? (block.body as string[]) : [];
  const trimmed = rule.trim();
  const duplicate = current.some(
    (e) => e.trim().toLowerCase() === trimmed.toLowerCase(),
  );
  const openRevision =
    revisions.data?.find((r) => r._id === revisionId) ?? null;

  const save = async () => {
    try {
      const revision = await createDraft.mutateAsync({
        key: EXCEPTIONS_KEY,
        body: [...current, trimmed],
        rationale: `Thread judge exception, from judge feedback: "${feedback.text ?? ""}"`,
        createdBy: reviewer,
        feedbackIds: [feedback._id],
      });
      setRule("");
      setRevisionId(revision._id);
    } catch {
      // the server's reason is toasted by the mutation
    }
  };

  return (
    <>
      <Divider />
      <Typography.Title level={5}>Teach the judge</Typography.Title>
      <Typography.Paragraph type="secondary">
        If this is how Brickfi is meant to work, add a one-line rule so the
        judge stops raising it. It's saved as a draft revision of{" "}
        <Typography.Text code>{EXCEPTIONS_KEY}</Typography.Text>, and takes
        effect once you activate it.
      </Typography.Paragraph>

      {!block ? (
        <Alert
          type="info"
          showIcon
          message="The services API doesn't know judge exceptions yet - deploy it first."
        />
      ) : (
        <Flex vertical gap={8}>
          {block.status === "draft" ? (
            <Alert
              type="warning"
              showIcon
              message={`v${block.version} is a draft that isn't active yet - your rule is added on top of it, so activating yours includes its rules too.`}
            />
          ) : null}
          {current.length ? (
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              {current.map((e) => (
                <li key={e}>
                  <Typography.Text>{e}</Typography.Text>
                </li>
              ))}
            </ul>
          ) : (
            <Typography.Text type="secondary">No exceptions yet.</Typography.Text>
          )}
          <Input.TextArea
            value={rule}
            // one line each - the judge reads them as a bullet list
            onChange={(e) => setRule(e.target.value.replace(/\s*\n+\s*/g, " "))}
            maxLength={MAX_RULE_CHARS}
            showCount
            autoSize={{ minRows: 2, maxRows: 4 }}
            placeholder="e.g. A villa or rowhouse search also shows rowhouses and plots - that's intended."
          />
          <Flex justify="space-between" align="center">
            {block.version !== null ? (
              <Tag bordered={false}>
                {EXCEPTIONS_KEY} v{block.version} ({block.status})
              </Tag>
            ) : (
              <span />
            )}
            <Button
              type="primary"
              disabled={!trimmed || duplicate}
              title={duplicate ? "Already in the list" : undefined}
              loading={createDraft.isPending}
              onClick={save}
            >
              Save as draft
            </Button>
          </Flex>
        </Flex>
      )}

      <RevisionDrawer
        revision={openRevision}
        onClose={() => setRevisionId(null)}
      />
    </>
  );
}
