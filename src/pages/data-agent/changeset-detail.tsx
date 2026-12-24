import {
  Alert,
  Button,
  Descriptions,
  Input,
  Modal,
  Popconfirm,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import dayjs from "dayjs";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  useApproveChangeset,
  useChangeset,
  useProposeUndo,
  useRejectChangeset,
} from "../../hooks/data-agent-hooks";
import { ChangesetRow, ChangesetRowResult } from "../../types/data-agent";
import { RESULT_COLOR, STATUS_COLOR } from "./status-colors";

const showValue = (v: unknown) => {
  if (v === null || v === undefined || v === "") {
    return <Typography.Text type="secondary">empty</Typography.Text>;
  }
  const text = typeof v === "string" ? v : JSON.stringify(v);
  return (
    <Typography.Paragraph
      style={{ marginBottom: 0, whiteSpace: "pre-wrap" }}
      ellipsis={{ rows: 4, expandable: true }}
    >
      {text}
    </Typography.Paragraph>
  );
};

// one changeset as a before/after table, with tick boxes to leave rows out
export function ChangesetDetailPage() {
  const { changesetId } = useParams();
  const navigate = useNavigate();
  const { data: changeset, isLoading } = useChangeset(changesetId);
  const approve = useApproveChangeset();
  const reject = useRejectChangeset();
  const undo = useProposeUndo();

  const [selected, setSelected] = useState<string[]>([]);
  const [tickedFor, setTickedFor] = useState<string>();
  const [rejecting, setRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  // every row starts ticked - once per changeset, so a refetch keeps unticks
  if (changeset && tickedFor !== changeset._id) {
    setTickedFor(changeset._id);
    setSelected(changeset.rows.map((r) => r._id));
  }

  const isOpen = changeset?.status === "proposed";
  const movesMap = useMemo(
    () =>
      changeset?.rows.some(
        (r) => r.field === "info.location.mapLink" && selected.includes(r._id)
      ),
    [changeset, selected]
  );

  if (isLoading || !changeset) {
    return <Typography.Text>Loading…</Typography.Text>;
  }

  const excludeRowIds = changeset.rows
    .map((r) => r._id)
    .filter((id) => !selected.includes(id));

  const onApprove = () =>
    approve.mutate({ id: changeset._id, excludeRowIds });

  const onReject = () =>
    reject.mutate(
      { id: changeset._id, reason: rejectReason },
      { onSuccess: () => setRejecting(false) }
    );

  const onUndo = () =>
    undo.mutate(changeset._id, {
      onSuccess: (created) => navigate(`/data-agent/${created._id}`),
    });

  return (
    <>
      <Space style={{ marginBottom: 8 }}>
        <Link to="/data-agent">← All changesets</Link>
      </Space>
      <Typography.Title level={4} style={{ marginTop: 0 }}>
        {changeset.title}{" "}
        <Tag color={STATUS_COLOR[changeset.status]}>{changeset.status}</Tag>
      </Typography.Title>

      <Descriptions size="small" column={2} style={{ marginBottom: 16 }}>
        <Descriptions.Item label="Proposed by">{changeset.proposedBy}</Descriptions.Item>
        <Descriptions.Item label="Proposed">
          {dayjs(changeset.createdAt).format("DD MMM YYYY, HH:mm")}
        </Descriptions.Item>
        {changeset.reviewedBy && (
          <Descriptions.Item label="Reviewed by">{changeset.reviewedBy}</Descriptions.Item>
        )}
        {changeset.reviewedAt && (
          <Descriptions.Item label="Reviewed">
            {dayjs(changeset.reviewedAt).format("DD MMM YYYY, HH:mm")}
          </Descriptions.Item>
        )}
        {changeset.rejectReason && (
          <Descriptions.Item label="Rejected because" span={2}>
            {changeset.rejectReason}
          </Descriptions.Item>
        )}
        {changeset.undoOf && (
          <Descriptions.Item label="Undoes" span={2}>
            <Link to={`/data-agent/${changeset.undoOf}`}>the earlier changeset</Link>
          </Descriptions.Item>
        )}
        {changeset.summary && (
          <Descriptions.Item label="Summary" span={2}>
            {changeset.summary}
          </Descriptions.Item>
        )}
      </Descriptions>

      {isOpen && movesMap && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message="Map link edits"
          description="Moving a project 100 m or more clears its localities, corridors and surroundings data. The pipeline maps them again afterwards."
        />
      )}

      <Table<ChangesetRow>
        rowKey="_id"
        dataSource={changeset.rows}
        pagination={false}
        rowSelection={
          isOpen
            ? {
                selectedRowKeys: selected,
                onChange: (keys) => setSelected(keys as string[]),
              }
            : undefined
        }
        columns={[
          {
            title: "Project",
            dataIndex: "projectName",
            width: 200,
            render: (name, r) => (
              <Link to={`/projects/${r.projectId}/edit`} target="_blank">
                {name || r.projectId}
              </Link>
            ),
          },
          { title: "Field", dataIndex: "field", width: 200 },
          { title: "Before", dataIndex: "oldValue", render: showValue },
          { title: "After", dataIndex: "newValue", render: showValue },
          {
            title: "Reason",
            dataIndex: "reason",
            render: (reason, r) => (
              <>
                <div>{reason}</div>
                {r.evidence && (
                  <Typography.Text type="secondary">{r.evidence}</Typography.Text>
                )}
              </>
            ),
          },
          ...(isOpen
            ? []
            : [
                {
                  title: "Result",
                  dataIndex: "result",
                  width: 160,
                  render: (result: ChangesetRowResult, r: ChangesetRow) => (
                    <>
                      <Tag color={RESULT_COLOR[result]}>{result}</Tag>
                      {r.resultNote && (
                        <div>
                          <Typography.Text type="secondary">{r.resultNote}</Typography.Text>
                        </div>
                      )}
                    </>
                  ),
                },
              ]),
        ]}
      />

      <Space style={{ marginTop: 16 }}>
        {isOpen && (
          <>
            <Popconfirm
              title={`Apply ${selected.length} of ${changeset.rows.length} edits?`}
              onConfirm={onApprove}
              okText="Apply"
              disabled={!selected.length}
            >
              <Button type="primary" loading={approve.isPending} disabled={!selected.length}>
                Approve {selected.length} of {changeset.rows.length}
              </Button>
            </Popconfirm>
            <Button danger onClick={() => setRejecting(true)}>
              Reject
            </Button>
          </>
        )}
        {(changeset.status === "applied" || changeset.status === "partially-applied") && (
          <Popconfirm
            title="Create a new changeset that puts back the old values?"
            onConfirm={onUndo}
            okText="Propose undo"
          >
            <Button loading={undo.isPending}>Propose undo</Button>
          </Popconfirm>
        )}
      </Space>

      <Modal
        title="Reject changeset"
        open={rejecting}
        onOk={onReject}
        okText="Reject"
        okButtonProps={{ danger: true, disabled: !rejectReason.trim(), loading: reject.isPending }}
        onCancel={() => setRejecting(false)}
      >
        <Input.TextArea
          rows={3}
          placeholder="Why? The agent and the team see this."
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
        />
      </Modal>
    </>
  );
}
