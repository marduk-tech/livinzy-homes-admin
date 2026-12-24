import { Badge, Space, Table, Tabs, Tag, Tooltip, Typography } from "antd";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useChangesets } from "../../hooks/data-agent-hooks";
import { ChangesetSummary } from "../../types/data-agent";
import { changesetLabel } from "./labels";

dayjs.extend(relativeTime);

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function ChangesetsListPage() {
  const [tab, setTab] = useState<"proposed" | "history">("proposed");
  const navigate = useNavigate();
  const { data, isLoading } = useChangesets(tab);
  const { data: waiting } = useChangesets("proposed");

  const table = (
    <Table<ChangesetSummary>
      rowKey="_id"
      loading={isLoading}
      dataSource={data?.items || []}
      pagination={{ pageSize: 50, hideOnSinglePage: true }}
      onRow={(c) => ({
        onClick: () => navigate(`/data-agent/${c._id}`),
        style: { cursor: "pointer" },
      })}
      locale={{
        emptyText:
          tab === "proposed"
            ? "Nothing to review. Suggestions from the data agent show up here."
            : "Nothing reviewed yet.",
      }}
      columns={[
        {
          title: "Suggested change",
          dataIndex: "title",
          render: (title, c) => (
            <Space direction="vertical" size={0}>
              <Typography.Text strong>{title}</Typography.Text>
              {c.undoOf && (
                <Typography.Text type="secondary">
                  Puts back the old values of “{c.undoOfTitle || "an earlier change"}”
                </Typography.Text>
              )}
            </Space>
          ),
        },
        {
          title: "Size",
          width: 190,
          render: (_, c) =>
            `${plural(c.rowCount, "change")} · ${plural(c.projectCount, "project")}`,
        },
        {
          title: "Status",
          width: 150,
          render: (_, c) => {
            const s = changesetLabel(c);
            return (
              <Tooltip title={s.help}>
                <Tag color={s.color}>{s.label}</Tag>
              </Tooltip>
            );
          },
        },
        {
          title: "Suggested",
          dataIndex: "createdAt",
          width: 160,
          render: (d, c) => (
            <Tooltip title={dayjs(d).format("DD MMM YYYY, HH:mm")}>
              <span>{dayjs(d).fromNow()}</span>
              <div>
                <Typography.Text type="secondary">
                  by {c.proposedBy === "data-agent" ? "data agent" : c.proposedBy}
                </Typography.Text>
              </div>
            </Tooltip>
          ),
        },
        ...(tab === "history"
          ? [
              {
                title: "Reviewed by",
                dataIndex: "reviewedBy",
                width: 220,
                render: (who: string, c: ChangesetSummary) =>
                  who ? (
                    <>
                      <div>{who}</div>
                      <Typography.Text type="secondary">
                        {dayjs(c.reviewedAt).fromNow()}
                      </Typography.Text>
                    </>
                  ) : null,
              },
            ]
          : []),
      ]}
    />
  );

  return (
    <>
      <Typography.Title level={4} style={{ marginBottom: 4 }}>
        Data agent changes
      </Typography.Title>
      <Typography.Paragraph type="secondary">
        The data agent never edits projects itself. It suggests changes here, and
        nothing is saved until someone applies them.
      </Typography.Paragraph>
      <Tabs
        activeKey={tab}
        onChange={(k) => setTab(k as "proposed" | "history")}
        items={[
          {
            key: "proposed",
            label: (
              <Space size={6}>
                Needs review
                <Badge count={waiting?.total || 0} showZero={false} />
              </Space>
            ),
            children: table,
          },
          { key: "history", label: "History", children: table },
        ]}
      />
    </>
  );
}
