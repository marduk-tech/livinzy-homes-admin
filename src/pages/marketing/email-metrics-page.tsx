import { ReloadOutlined } from "@ant-design/icons";
import {
  Alert,
  Button,
  Card,
  Col,
  Empty,
  Flex,
  Row,
  Segmented,
  Space,
  Statistic,
  Switch,
  Table,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { useState } from "react";
import { useEmailMetrics, useEmailMetricsMessages } from "../../hooks/marketing-hooks";
import { errorMessage } from "../../libs/api-error";
import type {
  EmailMetricsFilter,
  EmailMetricsMessage,
  EmailTemplateMetrics,
} from "../../libs/api/marketing";

// Admin > Marketing > Email Metrics: what happened to the emails we sent
// through Resend, per template - from Resend's webhook events (services:
// resend-webhook.service.js).

const PERIODS = [
  { value: 7, label: "7 days" },
  { value: 30, label: "30 days" },
  { value: 90, label: "90 days" },
  { value: 0, label: "All time" },
];

// emails seen only through the webhook, with no template tag (sent before tracking)
const NO_TEMPLATE_LABEL = "Untagged (sent before tracking)";

const formatRate = (rate: number | null) => (rate === null ? "-" : `${rate}%`);

const formatDate = (value?: string | null) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "-";

// a count with its rate under it
function CountWithRate({ count, rate, tooltip }: { count: number; rate: number | null; tooltip: string }) {
  return (
    <Tooltip title={tooltip}>
      <Space direction="vertical" size={0}>
        <Typography.Text>{count}</Typography.Text>
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {formatRate(rate)}
        </Typography.Text>
      </Space>
    </Tooltip>
  );
}

function MessageStatus({ message }: { message: EmailMetricsMessage }) {
  const tags = [
    message.deliveredAt && (
      <Tag key="delivered" color="green">
        Delivered
      </Tag>
    ),
    message.delayedAt && !message.deliveredAt && (
      <Tag key="delayed" color="gold">
        Delayed
      </Tag>
    ),
    message.openedAt && (
      <Tag key="opened" color="blue">
        Opened{message.openCount > 1 ? ` ×${message.openCount}` : ""}
      </Tag>
    ),
    message.clickedAt && (
      <Tag key="clicked" color="geekblue">
        Clicked{message.clickCount > 1 ? ` ×${message.clickCount}` : ""}
      </Tag>
    ),
    message.bouncedAt && (
      <Tooltip key="bounced" title={[message.bounce?.type, message.bounce?.message].filter(Boolean).join(": ")}>
        <Tag color="red">Bounced</Tag>
      </Tooltip>
    ),
    message.complainedAt && (
      <Tag key="complained" color="volcano">
        Marked spam
      </Tag>
    ),
    message.failedAt && (
      <Tag key="failed" color="red">
        Failed
      </Tag>
    ),
  ].filter(Boolean);
  return tags.length ? <Space size={4} wrap>{tags}</Space> : <Tag>Sent</Tag>;
}

function TemplateMessages({ template, filter }: { template: string | null; filter: EmailMetricsFilter }) {
  const { data = [], isLoading, error } = useEmailMetricsMessages(template, filter);

  if (error)
    return <Alert type="error" showIcon message={errorMessage(error, "Failed to load emails")} />;

  const columns: ColumnsType<EmailMetricsMessage> = [
    { title: "To", key: "to", render: (_, m) => m.to?.join(", ") || "-" },
    { title: "Subject", dataIndex: "subject", ellipsis: true },
    { title: "Sent", key: "sentAt", width: 180, render: (_, m) => formatDate(m.sentAt) },
    { title: "Status", key: "status", render: (_, m) => <MessageStatus message={m} /> },
    {
      title: "Links clicked",
      key: "clicks",
      ellipsis: true,
      render: (_, m) => {
        const links = [...new Set(m.clicks?.map((c) => c.link).filter(Boolean))];
        return links.length ? (
          <Space direction="vertical" size={0}>
            {links.map((link) => (
              <Typography.Link key={link} href={link ?? undefined} target="_blank" ellipsis style={{ maxWidth: 280 }}>
                {link}
              </Typography.Link>
            ))}
          </Space>
        ) : (
          <Typography.Text type="secondary">-</Typography.Text>
        );
      },
    },
  ];

  return (
    <Table
      rowKey="_id"
      size="small"
      loading={isLoading}
      columns={columns}
      dataSource={data}
      pagination={{ defaultPageSize: 10, showSizeChanger: true }}
      footer={() => (
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          The latest {data.length} email(s) in this period
        </Typography.Text>
      )}
    />
  );
}

export function EmailMetricsPage() {
  const [days, setDays] = useState(30);
  const [includeTest, setIncludeTest] = useState(false);
  const filter: EmailMetricsFilter = { days: days || undefined, includeTest };
  const { data, isLoading, isFetching, error, refetch } = useEmailMetrics(filter);

  if (error)
    return (
      <Alert
        type="error"
        showIcon
        message="Failed to load email metrics"
        description={errorMessage(error, "Unknown error")}
        action={<Button onClick={() => refetch()}>Retry</Button>}
      />
    );

  const totals = data?.totals;
  const columns: ColumnsType<EmailTemplateMetrics> = [
    {
      title: "Template",
      key: "template",
      sorter: (a, b) => (a.template ?? "").localeCompare(b.template ?? ""),
      render: (_, row) =>
        row.template ? (
          <Typography.Text strong>{row.template}</Typography.Text>
        ) : (
          <Typography.Text type="secondary">{NO_TEMPLATE_LABEL}</Typography.Text>
        ),
    },
    { title: "Sent", dataIndex: "sent", sorter: (a, b) => a.sent - b.sent, defaultSortOrder: "descend" },
    {
      title: "Delivered",
      key: "delivered",
      sorter: (a, b) => (a.deliveryRate ?? -1) - (b.deliveryRate ?? -1),
      render: (_, r) => <CountWithRate count={r.delivered} rate={r.deliveryRate} tooltip="Delivered, of sent" />,
    },
    {
      title: "Opened",
      key: "opened",
      sorter: (a, b) => (a.openRate ?? -1) - (b.openRate ?? -1),
      render: (_, r) => (
        <CountWithRate
          count={r.opened}
          rate={r.openRate}
          tooltip={`Opened at least once, of delivered (${r.totalOpens} opens in all)`}
        />
      ),
    },
    {
      title: "Clicked",
      key: "clicked",
      sorter: (a, b) => (a.clickRate ?? -1) - (b.clickRate ?? -1),
      render: (_, r) => (
        <CountWithRate
          count={r.clicked}
          rate={r.clickRate}
          tooltip={`Clicked a link at least once, of delivered (${r.totalClicks} clicks in all)`}
        />
      ),
    },
    {
      title: "Click-to-open",
      key: "ctor",
      sorter: (a, b) => (a.clickToOpenRate ?? -1) - (b.clickToOpenRate ?? -1),
      render: (_, r) => (
        <Tooltip title="Clicked, of opened">
          <Typography.Text>{formatRate(r.clickToOpenRate)}</Typography.Text>
        </Tooltip>
      ),
    },
    {
      title: "Bounced",
      key: "bounced",
      sorter: (a, b) => (a.bounceRate ?? -1) - (b.bounceRate ?? -1),
      render: (_, r) => <CountWithRate count={r.bounced} rate={r.bounceRate} tooltip="Bounced, of sent" />,
    },
    {
      title: "Spam",
      key: "complained",
      sorter: (a, b) => a.complained - b.complained,
      render: (_, r) => (
        <CountWithRate count={r.complained} rate={r.complaintRate} tooltip="Marked as spam, of delivered" />
      ),
    },
    {
      title: "Last sent",
      key: "lastSentAt",
      width: 180,
      sorter: (a, b) => new Date(a.lastSentAt ?? 0).getTime() - new Date(b.lastSentAt ?? 0).getTime(),
      render: (_, r) => formatDate(r.lastSentAt),
    },
  ];

  return (
    <Space direction="vertical" size="middle" style={{ width: "100%" }}>
      <Flex justify="space-between" align="center" gap={12} wrap="wrap">
        <Space wrap>
          <Segmented<number> value={days} onChange={setDays} options={PERIODS} />
          <Space size={6}>
            <Switch size="small" checked={includeTest} onChange={setIncludeTest} />
            <Typography.Text>Include test sends</Typography.Text>
          </Space>
        </Space>
        <Button icon={<ReloadOutlined />} loading={isFetching} onClick={() => refetch()}>
          Refresh
        </Button>
      </Flex>

      <Row gutter={[12, 12]}>
        {[
          { title: "Sent", value: totals?.sent ?? 0, suffix: undefined },
          { title: "Delivery rate", value: totals?.deliveryRate ?? "-", suffix: totals?.deliveryRate != null ? "%" : undefined },
          { title: "Open rate", value: totals?.openRate ?? "-", suffix: totals?.openRate != null ? "%" : undefined },
          { title: "Click rate", value: totals?.clickRate ?? "-", suffix: totals?.clickRate != null ? "%" : undefined },
          { title: "Bounce rate", value: totals?.bounceRate ?? "-", suffix: totals?.bounceRate != null ? "%" : undefined },
          { title: "Spam rate", value: totals?.complaintRate ?? "-", suffix: totals?.complaintRate != null ? "%" : undefined },
        ].map((stat) => (
          <Col key={stat.title} xs={12} md={8} lg={4}>
            <Card size="small" loading={isLoading}>
              <Statistic title={stat.title} value={stat.value} suffix={stat.suffix} />
            </Card>
          </Col>
        ))}
      </Row>

      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        Open, click and spam rates are of delivered emails. Opens run high: Apple Mail opens every email it receives
        to load images, so click rate is the more reliable measure. Emails are tracked from when tracking went live,
        and only sends from production.
      </Typography.Text>

      <Table
        rowKey={(row) => row.template ?? "__no_template__"}
        size="small"
        loading={isLoading}
        columns={columns}
        dataSource={data?.rows ?? []}
        pagination={false}
        locale={{
          emptyText: (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="No tracked emails in this period yet. Emails show up here once they're sent with tracking on and Resend's webhook is set up."
            />
          ),
        }}
        expandable={{
          expandRowByClick: true,
          expandedRowRender: (row) => <TemplateMessages template={row.template} filter={filter} />,
        }}
      />
    </Space>
  );
}
