import { Alert, Button, Card, Collapse, Descriptions, Flex, List, Modal, Space, Table, Tag, Tooltip, Typography } from "antd";
import { useState } from "react";
import { useSyncWebshare, useWebshareStatus } from "../../hooks/portal-gateway-hooks";
import type { ProxyReplacement, WebshareSyncDiff } from "../../libs/api/portal-gateway";
import { ms } from "./format";

const STATE_COLOR: Record<ProxyReplacement["state"], string> = {
  queued: "default",
  submitted: "processing",
  completed: "green",
  failed: "red",
};

const ago = (iso: string | null) => (iso ? `${ms(Date.now() - Date.parse(iso))} ago` : "never");
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString() : "—");

function DiffModal({ diff, onClose }: { diff?: WebshareSyncDiff; onClose: () => void }) {
  const groups: [string, string[], string][] = diff
    ? [
        ["Adopted (already in the pool, now managed by Webshare)", diff.adopted, "blue"],
        ["Added", diff.added, "green"],
        ["Removed", diff.removed, "red"],
        ["Waiting to be removed (in use right now)", diff.waiting, "orange"],
        ["New credentials", diff.credentialsChanged, "purple"],
      ]
    : [];
  return (
    <Modal
      title={diff?.dryRun ? "Sync preview (nothing changed)" : "Sync result"}
      open={!!diff}
      onCancel={onClose}
      footer={<Button onClick={onClose}>Close</Button>}
      width={640}
    >
      {diff && (
        <Flex vertical gap={12}>
          <Typography.Text>
            Webshare lists {diff.listed} proxies · {diff.unchanged} unchanged
          </Typography.Text>
          {groups
            .filter(([, items]) => items.length)
            .map(([title, items, color]) => (
              <Collapse
                key={title}
                size="small"
                items={[
                  {
                    key: title,
                    label: (
                      <Space>
                        <Tag color={color}>{items.length}</Tag>
                        {title}
                      </Space>
                    ),
                    children: (
                      <Typography.Text style={{ fontFamily: "monospace", fontSize: 12 }}>{items.join(", ")}</Typography.Text>
                    ),
                  },
                ]}
              />
            ))}
          {diff.skipped.length > 0 && (
            <List
              size="small"
              bordered
              header="Skipped"
              dataSource={diff.skipped}
              renderItem={(s) => (
                <List.Item>
                  <Typography.Text code>{s.endpoint}</Typography.Text> {s.reason}
                </List.Item>
              )}
            />
          )}
        </Flex>
      )}
    </Modal>
  );
}

function Replacements({ rows }: { rows: ProxyReplacement[] }) {
  return (
    <Table
      size="small"
      rowKey="id"
      dataSource={rows}
      pagination={false}
      scroll={{ y: 260 }}
      columns={[
        { title: "When", dataIndex: "createdAt", width: 110, render: (v: string) => <Tooltip title={when(v)}>{ago(v)}</Tooltip> },
        {
          title: "Proxy",
          key: "proxy",
          render: (_, r) => (
            <Typography.Text style={{ fontFamily: "monospace", fontSize: 12 }}>
              {r.oldEndpoint} → {r.newEndpoint ?? "…"}
            </Typography.Text>
          ),
        },
        {
          title: "Why",
          key: "why",
          render: (_, r) => (
            <Space size={4}>
              <Tag color={r.reason === "auto" ? "purple" : "blue"}>{r.reason}</Tag>
              {r.trigger && <Typography.Text style={{ fontSize: 12 }}>{r.trigger}</Typography.Text>}
            </Space>
          ),
        },
        {
          title: "State",
          dataIndex: "state",
          width: 120,
          render: (s: ProxyReplacement["state"], r) => (
            <Tooltip title={r.error ?? undefined}>
              <Tag color={STATE_COLOR[s]}>{s}</Tag>
            </Tooltip>
          ),
        },
      ]}
    />
  );
}

export function WebsharePanel() {
  const { data, error } = useWebshareStatus();
  const sync = useSyncWebshare();
  const [diff, setDiff] = useState<WebshareSyncDiff>();

  if (error || !data) return null;
  if (!data.configured) {
    return (
      <Alert
        type="info"
        showIcon
        message="Webshare isn't connected"
        description="Set WEBSHARE_KEY on the script server to keep these proxies in sync with Webshare and replace them from here."
      />
    );
  }

  const run = (dryRun: boolean) => sync.mutate({ dryRun }, { onSuccess: setDiff });
  const { plan, autoReplace } = data;
  const active = data.replacements.filter((r) => r.state === "queued" || r.state === "submitted").length;

  return (
    <Card
      size="small"
      title={
        <Space>
          Webshare
          {data.enabled ? <Tag color="green">auto-sync on</Tag> : <Tag>auto-sync off</Tag>}
          {active > 0 && <Tag color="processing">{active} replacing</Tag>}
        </Space>
      }
      extra={
        <Space>
          <Button size="small" loading={sync.isPending && sync.variables?.dryRun} onClick={() => run(true)}>
            Preview sync
          </Button>
          <Button size="small" type="primary" loading={sync.isPending && !sync.variables?.dryRun} onClick={() => run(false)}>
            Sync now
          </Button>
        </Space>
      }
    >
      <Flex vertical gap={8}>
        {!data.enabled && (
          <Typography.Text type="secondary">
            Auto-sync is off. Preview a sync first, then turn on webshare.enabled in the Config tab.
          </Typography.Text>
        )}
        {(data.lastError || data.planError) && (
          <Alert type="warning" showIcon message={data.lastError ?? `Couldn't read the plan: ${data.planError}`} />
        )}
        <Descriptions size="small" column={{ xs: 1, md: 2, xl: 4 }}>
          <Descriptions.Item label="Last sync">
            <Tooltip title={when(data.lastSyncAt)}>{ago(data.lastSyncAt)}</Tooltip>
          </Descriptions.Item>
          <Descriptions.Item label="Next full refresh">
            <Tooltip title="Webshare swaps every IP then. The sync picks up the new list within a few minutes and the warmer re-mints.">
              {when(plan?.nextRefreshAt ?? null)}
            </Tooltip>
          </Descriptions.Item>
          <Descriptions.Item label="Replacements left">
            {plan ? `${plan.replacementsAvailable} / ${plan.replacementsTotal}` : "—"}
          </Descriptions.Item>
          <Descriptions.Item label="Auto-replace">
            {autoReplace.enabled ? (
              <Tooltip
                title={`A proxy retired on one broker is replaced unless it made more than ${autoReplace.keepIfOtherGoodFetchesAbove} good fetches on the others. At most ${autoReplace.maxPerDay} a day, and ${autoReplace.reserve} replacements are kept for this page.`}
              >
                {autoReplace.pausedReason ? <Tag color="orange">paused: {autoReplace.pausedReason}</Tag> : <Tag color="green">on</Tag>}
              </Tooltip>
            ) : (
              <Tag>off</Tag>
            )}
          </Descriptions.Item>
        </Descriptions>
        {data.replacements.length > 0 && (
          <Collapse
            size="small"
            items={[
              {
                key: "replacements",
                label: `Recent replacements (${data.replacements.length})`,
                children: <Replacements rows={data.replacements} />,
              },
            ]}
          />
        )}
      </Flex>
      <DiffModal diff={diff} onClose={() => setDiff(undefined)} />
    </Card>
  );
}
