import { ArrowRightOutlined } from "@ant-design/icons";
import {
  Alert,
  Button,
  Card,
  Input,
  Modal,
  Popconfirm,
  Space,
  Steps,
  Table,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  useApproveChangeset,
  useChangeset,
  useProposeUndo,
  useRejectChangeset,
} from "../../hooks/data-agent-hooks";
import { Changeset, ChangesetRow } from "../../types/data-agent";
import { changesetLabel, fieldLabel, ROW_RESULT } from "./labels";

const when = (d?: string) => (d ? dayjs(d).format("DD MMM YYYY, HH:mm") : "");
const who = (name?: string) => (name === "data-agent" ? "the data agent" : name || "admin");

const isEmpty = (v: unknown) =>
  v === null || v === undefined || v === "" || (Array.isArray(v) && !v.length);
const asText = (v: unknown) => {
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return v.join(", ");
  return JSON.stringify(v);
};

function ValueChange({ row }: { row: ChangesetRow }) {
  const box = (bg: string, color: string): React.CSSProperties => ({
    background: bg,
    color,
    padding: "2px 6px",
    borderRadius: 4,
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
  });
  return (
    <Space align="start" wrap>
      {isEmpty(row.oldValue) ? (
        <Typography.Text type="secondary" italic>
          empty
        </Typography.Text>
      ) : (
        <span style={{ ...box("#fff1f0", "#a8071a"), textDecoration: "line-through" }}>
          {asText(row.oldValue)}
        </span>
      )}
      <ArrowRightOutlined style={{ color: "#999", marginTop: 4 }} />
      {isEmpty(row.newValue) ? (
        <Typography.Text type="secondary" italic>
          empty
        </Typography.Text>
      ) : (
        <span style={box("#f6ffed", "#135200")}>{asText(row.newValue)}</span>
      )}
    </Space>
  );
}

function Progress({ c }: { c: Changeset }) {
  const rejected = c.status === "rejected";
  const reverted = c.revert?.status === "applied";
  const done = !["proposed", "applying"].includes(c.status);
  const items = [
    { title: "Suggested", description: `${when(c.createdAt)} by ${who(c.proposedBy)}` },
    {
      title: rejected ? "Rejected" : "Reviewed",
      description: done ? `${when(c.reviewedAt)} by ${who(c.reviewedBy)}` : "Waiting for you",
      status: rejected ? ("error" as const) : undefined,
    },
    ...(rejected
      ? []
      : [{ title: "Saved", description: done ? changesetLabel({ ...c, revert: null }).label : "" }]),
    ...(reverted
      ? [{ title: "Reverted", description: `${when(c.revert?.reviewedAt)} by ${who(c.revert?.reviewedBy)}` }]
      : []),
  ];
  const current = !done ? 1 : items.length;
  return <Steps size="small" current={current} items={items} style={{ marginBottom: 20 }} />;
}

function Explainer({ c }: { c: Changeset }) {
  const revertLink = c.revert && <Link to={`/data-agent/${c.revert._id}`}>Open the revert</Link>;
  return (
    <Space direction="vertical" style={{ width: "100%", marginBottom: 16 }}>
      {c.undoOf && (
        <Alert
          type="info"
          showIcon
          message="This is a revert"
          description={
            <>
              Applying it puts back the values from before{" "}
              <Link to={`/data-agent/${c.undoOf}`}>“{c.undoOfTitle || "the earlier change"}”</Link>.
            </>
          }
        />
      )}
      {c.status === "proposed" && (
        <Alert
          type="info"
          showIcon
          message="Nothing has changed yet"
          description="Check each change. Untick anything you don't want, then click Apply. Unticked changes are left out."
        />
      )}
      {(c.status === "partially-applied" || c.status === "failed") && (
        <Alert
          type="warning"
          showIcon
          message={c.status === "failed" ? "None of the changes were saved" : "Some changes weren't saved"}
          description="Hover a result to see why. Skipped means someone changed that value after it was suggested, so it wasn't overwritten."
        />
      )}
      {c.status === "rejected" && (
        <Alert
          type="warning"
          showIcon
          message={`Rejected by ${who(c.reviewedBy)}`}
          description={c.rejectReason}
        />
      )}
      {c.revert?.status === "proposed" && (
        <Alert type="warning" showIcon message="A revert of these changes is waiting for review" action={revertLink} />
      )}
      {c.revert?.status === "applied" && (
        <Alert
          type="success"
          showIcon
          message={`These changes were reverted on ${when(c.revert.reviewedAt)}`}
          action={revertLink}
        />
      )}
    </Space>
  );
}

export function ChangesetDetailPage() {
  const { changesetId } = useParams();
  const navigate = useNavigate();
  const { data: c, isLoading } = useChangeset(changesetId);
  const approve = useApproveChangeset();
  const reject = useRejectChangeset();
  const revert = useProposeUndo();

  const [selected, setSelected] = useState<string[]>([]);
  const [tickedFor, setTickedFor] = useState<string>();
  const [rejecting, setRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  // only reset ticks when a different changeset loads
  if (c && tickedFor !== c._id) {
    setTickedFor(c._id);
    setSelected(c.rows.map((r) => r._id));
  }

  if (isLoading || !c) return <Typography.Text>Loading…</Typography.Text>;

  const open = c.status === "proposed";
  const canRevert = ["applied", "partially-applied"].includes(c.status) && !c.revert;
  const movesMap = c.rows.some((r) => r.field === "info.location.mapLink" && selected.includes(r._id));
  const status = changesetLabel(c);

  return (
    <>
      <div>
        <Link to="/data-agent">← Data agent changes</Link>
      </div>
      <Space align="center" style={{ marginTop: 8 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>
          {c.title}
        </Typography.Title>
        <Tooltip title={status.help}>
          <Tag color={status.color}>{status.label}</Tag>
        </Tooltip>
      </Space>
      {c.summary && (
        <Typography.Paragraph type="secondary" style={{ marginTop: 4 }}>
          {c.summary}
        </Typography.Paragraph>
      )}

      <Card size="small" style={{ margin: "16px 0" }}>
        <Progress c={c} />
        <Explainer c={c} />
        {open && movesMap && (
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
            message="Map link change"
            description="Moving a project 100 m or more clears its localities, corridors and surroundings. The pipeline maps them again afterwards."
          />
        )}

        <Table<ChangesetRow>
          rowKey="_id"
          dataSource={c.rows}
          pagination={false}
          rowSelection={
            open
              ? { selectedRowKeys: selected, onChange: (keys) => setSelected(keys as string[]) }
              : undefined
          }
          columns={[
            {
              title: "Project",
              width: 200,
              render: (_, r) => (
                <Link to={`/projects/${r.projectId}/edit`} target="_blank">
                  {r.projectName || r.projectId}
                </Link>
              ),
            },
            {
              title: "Field",
              width: 170,
              render: (_, r) => (
                <Tooltip title={r.field}>
                  <span>{fieldLabel(r.field)}</span>
                </Tooltip>
              ),
            },
            { title: "Change", render: (_, r) => <ValueChange row={r} /> },
            {
              title: "Why",
              width: 420,
              render: (_, r) => (
                <div style={{ wordBreak: "break-word" }}>
                  <Typography.Paragraph
                    style={{ marginBottom: 4 }}
                    ellipsis={{ rows: 3, expandable: true, symbol: "more" }}
                  >
                    {r.reason}
                  </Typography.Paragraph>
                  {r.evidence && (
                    <Typography.Paragraph
                      type="secondary"
                      style={{ marginBottom: 0, fontSize: 12 }}
                      ellipsis={{ rows: 2, expandable: true, symbol: "show evidence" }}
                    >
                      {r.evidence}
                    </Typography.Paragraph>
                  )}
                </div>
              ),
            },
            ...(open
              ? []
              : [
                  {
                    title: "Result",
                    width: 150,
                    render: (_: unknown, r: ChangesetRow) => {
                      const res = ROW_RESULT[r.result];
                      return (
                        <Tooltip title={r.resultNote || res.help}>
                          <Tag color={res.color}>{res.label}</Tag>
                        </Tooltip>
                      );
                    },
                  },
                ]),
          ]}
        />
      </Card>

      {open && (
        <Space>
          <Popconfirm
            title={`Save ${selected.length} of ${c.rows.length} changes to the projects?`}
            onConfirm={() => approve.mutate({ id: c._id, excludeRowIds: c.rows.map((r) => r._id).filter((id) => !selected.includes(id)) })}
            okText="Apply"
            disabled={!selected.length}
          >
            <Button type="primary" loading={approve.isPending} disabled={!selected.length}>
              Apply {selected.length} of {c.rows.length} changes
            </Button>
          </Popconfirm>
          <Button danger onClick={() => setRejecting(true)}>
            Reject
          </Button>
        </Space>
      )}

      {canRevert && (
        <Popconfirm
          title="Revert these changes?"
          description={`This creates a revert that puts back the old values of the ${c.rows.filter((r) => r.result === "applied").length} saved change(s). It needs applying like any other change.`}
          onConfirm={() =>
            revert.mutate(c._id, { onSuccess: (created) => navigate(`/data-agent/${created._id}`) })
          }
          okText="Create revert"
        >
          <Button loading={revert.isPending}>Revert these changes</Button>
        </Popconfirm>
      )}

      <Modal
        title="Reject these changes"
        open={rejecting}
        onOk={() =>
          reject.mutate({ id: c._id, reason: rejectReason }, { onSuccess: () => setRejecting(false) })
        }
        okText="Reject"
        okButtonProps={{ danger: true, disabled: !rejectReason.trim(), loading: reject.isPending }}
        onCancel={() => setRejecting(false)}
      >
        <Typography.Paragraph type="secondary">
          Nothing will be changed. Say why, so the team and the agent can see it.
        </Typography.Paragraph>
        <Input.TextArea
          rows={3}
          placeholder="e.g. Duplicate of Purva Hallmark, retire it instead"
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
        />
      </Modal>
    </>
  );
}
