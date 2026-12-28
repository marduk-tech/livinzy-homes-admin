import { useAuth0 } from "@auth0/auth0-react";
import { MailOutlined } from "@ant-design/icons";
import { Flex, Input, Modal, Select, Tag, Typography } from "antd";
import { useEffect, useState } from "react";
import { useFetchEmailTemplates } from "../../hooks/marketing-hooks";
import { useSendUserTemplateEmailMutation } from "../../hooks/user-hooks";
import {
  getRequiredTemplateVariables,
  getTemplateVariables,
} from "../../libs/email-template";
import { User } from "../../types/user";

// Sends one of the email templates (Marketing > Email Templates) to a user
export function SendTemplateEmailModal({
  open,
  user,
  onClose,
}: {
  open: boolean;
  user?: User;
  onClose: () => void;
}) {
  const { user: authUser } = useAuth0();
  const [templateId, setTemplateId] = useState<string | undefined>();
  const [variables, setVariables] = useState<Record<string, string>>({});
  const { data: templates, isLoading, isError } = useFetchEmailTemplates();
  const sendMutation = useSendUserTemplateEmailMutation();

  useEffect(() => {
    if (open) {
      setTemplateId(undefined);
      setVariables({});
    }
  }, [open, user?._id]);

  const email = user?.profile?.email;
  const template = templates?.find((t) => t._id === templateId);
  const variableNames = getTemplateVariables(template?.html, template?.subject);
  const required = getRequiredTemplateVariables(
    template?.html,
    template?.subject,
  );
  const canSend =
    !!email && !!template && required.every((key) => variables[key]?.trim());

  const handleSend = () => {
    if (!user || !template) return;
    sendMutation.mutate(
      {
        userId: user._id,
        templateId: template._id,
        variables: Object.fromEntries(
          Object.entries(variables).filter(([, value]) => value.trim()),
        ),
        sentBy: authUser?.email,
      },
      { onSuccess: () => onClose() },
    );
  };

  return (
    <Modal
      title={`Send email to ${user?.profile?.name || "user"}`}
      open={open}
      onCancel={onClose}
      onOk={handleSend}
      okText="Send email"
      okButtonProps={{ disabled: !canSend, loading: sendMutation.isPending }}
    >
      <Flex vertical gap={12} style={{ marginTop: 16 }}>
        <div>
          {email ? (
            <Tag icon={<MailOutlined />} color="blue">
              {email}
            </Tag>
          ) : (
            <Tag color="red">User has no email address</Tag>
          )}
        </div>
        <Select
          showSearch
          style={{ width: "100%" }}
          placeholder="Select an email template"
          loading={isLoading}
          value={templateId}
          onChange={(id) => {
            setTemplateId(id);
            setVariables({});
          }}
          optionFilterProp="label"
          options={templates?.map((t) => ({
            value: t._id,
            label: t.subject
              ? `${t.name || "Untitled"} - ${t.subject}`
              : `${t.name || "Untitled"} (no subject)`,
            // the services API can't send one without these
            disabled: !t.name || !t.subject,
          }))}
        />
        {isError && (
          <Typography.Text type="danger">
            Failed to load email templates.
          </Typography.Text>
        )}
        {variableNames.length > 0 && (
          <>
            <Typography.Text type="secondary">
              This template needs values filled in
            </Typography.Text>
            {variableNames.map((name) => (
              <Input
                key={name}
                addonBefore={required.includes(name) ? `${name} *` : name}
                value={variables[name] ?? ""}
                onChange={(e) =>
                  setVariables((prev) => ({ ...prev, [name]: e.target.value }))
                }
              />
            ))}
          </>
        )}
      </Flex>
    </Modal>
  );
}
