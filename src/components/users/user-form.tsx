import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Checkbox, Form, Input, Modal, Select, Space, Typography } from "antd";
import PhoneInput from "antd-phone-input";
import { useAuth0 } from "@auth0/auth0-react";
import { useEffect, useState } from "react";
import { useGetAllLvnzyProjects } from "../../hooks/lvnzyprojects-hooks";
import {
  useAddLeadTrailCommentMutation,
  useCreateUserMutation,
  useSendReportEmailMutation,
  useUpdateUserMutation,
} from "../../hooks/user-hooks";

import {
  CreateSavedLvnzyProject,
  CreateUserPayload,
  UpdateUserPayload,
  User,
} from "../../types/user";
import { MarkdownTextArea } from "./markdown-textarea";

interface UserFormProps {
  data?: User;
  users: User[];
  onClose?: () => void;
}

export function UserForm({ data, users, onClose }: UserFormProps) {
  const [form] = Form.useForm();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { user: authUser } = useAuth0();
  const createUserMutation = useCreateUserMutation();
  const updateUserMutation = useUpdateUserMutation();
  const sendReportEmailMutation = useSendReportEmailMutation();
  const addLeadTrailCommentMutation = useAddLeadTrailCommentMutation();
  const [sendEmailForNewProjects, setSendEmailForNewProjects] = useState(true);
  // projects whose report is ready or verified - the ones that can be
  // shared with a user
  const { data: projects, isLoading: projectsLoading } =
    useGetAllLvnzyProjects(false, false, true);

  const logSharedProjectsTrail = (userId: string, projectIds: string[]) => {
    if (projectIds.length === 0) return;

    const projectNames = projectIds
      .map((id) => projects?.find((p: any) => p._id === id)?.meta?.projectName || id)
      .join(", ");
    const now = new Date().toISOString();

    addLeadTrailCommentMutation.mutate({
      userId,
      comment: `Brick360 Shared - ${projectNames}`,
      dateOriginal: now,
      addedBy: authUser?.email,
    });
  };

  // Pre-populate form when in edit mode
  useEffect(() => {
    if (data) {
      // clean the mobile number
      const cleanMobile = data.mobile?.replace(/[^0-9]/g, "") || "";
      const mobile = cleanMobile.slice(-10); // Take last 10 digits

      form.setFieldsValue({
        name: data.profile?.name || "",
        email: data.profile?.email || "",
        status: data.status || undefined,
        mobileNumber: {
          countryCode: Number(data.countryCode || "91"),
          phoneNumber: mobile,
        },
        collections: data.savedLvnzyProjects?.map((collection) => ({
          name: collection.collectionName,
          description: collection.collectionDescription || "",
          projects: collection.projects,
        })),
      });
    }
  }, [data, form]);

  const handleOk = async () => {
    try {
      const values = await form.validateFields();

      const collections = (values.collections || []).filter(Boolean);
      const savedLvnzyProjects = collections.map((collection: any) => ({
        collectionName: collection.name,
        // empty string clears it (brickfi-app treats "" as no description)
        collectionDescription: collection.description?.trim() || "",
        projects: collection.projects,
      }));

      let areaCode;
      let phoneNumber;
      let combinedNumber;
      let countryCode;

      // format mobile number
      if (values.mobileNumber?.phoneNumber) {
        areaCode = values.mobileNumber.areaCode || "";
        phoneNumber = values.mobileNumber.phoneNumber || "";
        combinedNumber = (areaCode + phoneNumber).replace(/[^0-9]/g, "");
        countryCode = values.mobileNumber.countryCode?.toString() || "91";
      }

      if (data) {
        // update existing user
        const payload: UpdateUserPayload = {
          mobile: combinedNumber,
          countryCode: countryCode,
          profile: {
            ...data.profile,
            name: values.name,
            email: values.email || data.profile?.email,
          },
          savedLvnzyProjects,
          status: values.status,
        };

        await updateUserMutation.mutateAsync({
          userId: data._id,
          userData: payload,
        });

        const oldProjectIds = new Set(
          (data.savedLvnzyProjects || []).flatMap((c: CreateSavedLvnzyProject) => c.projects)
        );
        const newProjectIds = savedLvnzyProjects
          .flatMap((c: CreateSavedLvnzyProject) => c.projects)
          .filter((id: string) => !oldProjectIds.has(id));

        logSharedProjectsTrail(data._id, newProjectIds);

        if (sendEmailForNewProjects && newProjectIds.length > 0) {
          sendReportEmailMutation.mutate({
            userId: data._id,
            projectIds: newProjectIds,
          });
        }
      } else {
        //  new user
        const payload: CreateUserPayload = {
          mobile: combinedNumber,
          countryCode: countryCode,
          profile: {
            name: values.name,
            email: values.email,
          },
          savedLvnzyProjects,
        };

        const createdUser = await createUserMutation.mutateAsync(payload);

        const newProjectIds = savedLvnzyProjects.flatMap(
          (c: CreateSavedLvnzyProject) => c.projects
        );
        logSharedProjectsTrail(createdUser._id, newProjectIds);
      }

      form.resetFields();
      setIsModalOpen(false);
      onClose?.();
    } catch (error) {
      console.error(error);
    }
  };

  const handleCancel = () => {
    form.resetFields();
    setIsModalOpen(false);
    onClose?.();
  };

  return (
    <>
      {!data && (
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setIsModalOpen(true)}
        >
          Add User
        </Button>
      )}

      <Modal
        title={data ? "Edit User" : "Create New User"}
        open={data ? true : isModalOpen}
        width={720}
        onOk={handleOk}
        onCancel={handleCancel}
        okText={data ? "Update" : "Create"}
        confirmLoading={
          data ? updateUserMutation.isPending : createUserMutation.isPending
        }
      >
        <Form form={form} layout="vertical" style={{ marginTop: 20 }}>
          <Form.Item
            name="name"
            label="Name"
            rules={[{ required: true, message: "Please enter user name" }]}
          >
            <Input placeholder="Enter user name" />
          </Form.Item>

          <Form.Item
            name="email"
            label="Email"
            rules={[
              { type: "email", message: "Please enter a valid email" },
            ]}
          >
            <Input placeholder="Enter email address" />
          </Form.Item>

          {data && (
            <Form.Item name="status" label="Status">
              <Select
                placeholder="Select status"
                options={[
                  { label: "360 Lead", value: "new-lead" },
                  { label: "Active Lead", value: "active-lead" },
                  { label: "Dropped Lead", value: "dropped-lead" },
                ]}
              />
            </Form.Item>
          )}

          <Form.Item
            name="mobileNumber"
            label="Mobile Number"
            validateTrigger="onSubmit"
            rules={[
              {
                validator: (_, { valid }) => {
                  if (valid(true)) return Promise.resolve();
                  return Promise.reject("Invalid phone number");
                },
              },
              {
                validator: (_, value) => {
                  if (!value?.phoneNumber) return Promise.resolve();

                  const areaCode = value.areaCode || "";
                  const phoneNumber = value.phoneNumber || "";
                  const combinedNumber = (areaCode + phoneNumber).replace(
                    /[^0-9]/g,
                    ""
                  );
                  const countryCode = value.countryCode?.toString() || "91";

                  const existingUser = users.find(
                    (user) =>
                      user.mobile === combinedNumber &&
                      user.countryCode === countryCode &&
                      user._id !== data?._id
                  );

                  if (existingUser) {
                    return Promise.reject("Mobile number already exists");
                  }
                  return Promise.resolve();
                },
              },
            ]}
            initialValue={{
              countryCode: 91,
              isoCode: "in",
            }}
          >
            <PhoneInput
              placeholder="Enter mobile number"
              enableArrow
              enableSearch
              disableParentheses
            />
          </Form.Item>

          <Form.List
            name="collections"
            initialValue={[{ name: "default", projects: [] }]}
          >
            {(fields, { add, remove }) => (
              <>
                {fields.map((field, index) => (
                  <div
                    key={field.key}
                    style={{
                      marginBottom: 16,
                      border: "1px solid #f0f0f0",
                      padding: 16,
                      borderRadius: 8,
                    }}
                  >
                    <Space align="baseline" style={{ marginBottom: 8 }}>
                      <Typography.Text strong>
                        Collection {index + 1}
                      </Typography.Text>
                      {fields.length > 1 && (
                        <Button
                          type="text"
                          danger
                          icon={<DeleteOutlined />}
                          onClick={() => remove(field.name)}
                        />
                      )}
                    </Space>

                    <Form.Item
                      {...field}
                      name={[field.name, "name"]}
                      label="Collection Name"
                      rules={[
                        {
                          required: true,
                          message: "Please enter collection name",
                        },
                      ]}
                    >
                      <Input placeholder="Enter collection name" />
                    </Form.Item>

                    <Form.Item
                      {...field}
                      name={[field.name, "description"]}
                      label="Collection Description (markdown)"
                      extra={
                        index === 0
                          ? "Shown to the user on brickchat in place of the welcome message"
                          : undefined
                      }
                    >
                      <MarkdownTextArea placeholder="e.g. comparison of the shortlisted projects against the user's requirement" />
                    </Form.Item>

                    <Form.Item
                      {...field}
                      name={[field.name, "projects"]}
                      label="Projects"
                      rules={[
                        {
                          required: true,
                          message: "Please select at least one project",
                        },
                      ]}
                    >
                      {projectsLoading ? (
                        <div style={{ textAlign: "center", padding: "10px" }}>
                          <Typography.Text type="secondary">
                            Loading projects...
                          </Typography.Text>
                        </div>
                      ) : projects ? (
                        <Select
                          mode="multiple"
                          placeholder="Select projects"
                          showSearch
                          filterOption={(
                            input: string,
                            option?: { label: string; value: string }
                          ) => {
                            if (!option?.label) return false;
                            return option.label
                              .toLowerCase()
                              .includes(input.toLowerCase());
                          }}
                          options={projects.map((project: any) => ({
                            label: project.meta?.projectName,
                            value: project._id,
                          }))}
                        />
                      ) : (
                        <div style={{ textAlign: "center", padding: "10px" }}>
                          <Typography.Text type="warning">
                            No projects available
                          </Typography.Text>
                        </div>
                      )}
                    </Form.Item>
                  </div>
                ))}

                <Button
                  type="dashed"
                  onClick={() => add()}
                  block
                  icon={<PlusOutlined />}
                >
                  Add Collection
                </Button>
              </>
            )}
          </Form.List>

          {data && (
            <Checkbox
              checked={sendEmailForNewProjects}
              onChange={(e) => setSendEmailForNewProjects(e.target.checked)}
              style={{ marginTop: 8 }}
            >
              Send email for new projects
            </Checkbox>
          )}
        </Form>
      </Modal>
    </>
  );
}
