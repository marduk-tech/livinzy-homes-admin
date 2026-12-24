import { Segmented, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useChangesets } from "../../hooks/data-agent-hooks";
import { ChangesetStatus, ChangesetSummary } from "../../types/data-agent";
import { STATUS_COLOR } from "./status-colors";

const FILTERS = ["proposed", "applied", "partially-applied", "rejected", "all"];

// Admin > Data agent: changesets the data agent proposed, newest first
export function ChangesetsListPage() {
  const [filter, setFilter] = useState("proposed");
  const { data, isLoading } = useChangesets(filter === "all" ? undefined : filter);

  return (
    <>
      <Typography.Title level={4}>Data agent changesets</Typography.Title>
      <Segmented
        options={FILTERS}
        value={filter}
        onChange={(v) => setFilter(String(v))}
        style={{ marginBottom: 16 }}
      />
      <Table<ChangesetSummary>
        rowKey="_id"
        loading={isLoading}
        dataSource={data?.items || []}
        pagination={{ pageSize: 50 }}
        columns={[
          {
            title: "Title",
            dataIndex: "title",
            render: (title, c) => <Link to={`/data-agent/${c._id}`}>{title}</Link>,
          },
          { title: "Projects", dataIndex: "projectCount", width: 100 },
          { title: "Edits", dataIndex: "rowCount", width: 90 },
          {
            title: "Status",
            dataIndex: "status",
            width: 150,
            render: (s: ChangesetStatus) => <Tag color={STATUS_COLOR[s]}>{s}</Tag>,
          },
          {
            title: "Proposed",
            dataIndex: "createdAt",
            width: 170,
            render: (d) => dayjs(d).format("DD MMM YYYY, HH:mm"),
          },
          { title: "Reviewed by", dataIndex: "reviewedBy", width: 200 },
        ]}
      />
    </>
  );
}
