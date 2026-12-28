import { PlusOutlined } from "@ant-design/icons";
import { Button, Empty, Flex, Form, Input, Modal, Select, Table } from "antd";
import dayjs from "dayjs";
import { useState } from "react";
import {
  useCreateFactoryTaskMutation,
  useFactoryTasks,
} from "../../hooks/factory-hooks";
import { errorMessage } from "../../libs/api-error";
import { NewFactoryTask } from "../../libs/api/factory";
import { FACTORY_REPOS, FactoryTask } from "../../types/brickchat-feedback";
import {
  FactoryAccountSelect,
  FactoryActions,
  FactoryStageTag,
} from "./factory-status";

// Work for Claude that didn't come from feedback. The list is read from
// GitHub, nothing here is saved in our database.
export function FactoryTab() {
  const { data, isLoading, isError, error } = useFactoryTasks();
  const createTask = useCreateFactoryTaskMutation();
  const [open, setOpen] = useState(false);
  const [form] = Form.useForm<NewFactoryTask>();

  const close = () => {
    setOpen(false);
    form.resetFields();
  };

  const submit = async () => {
    try {
      await createTask.mutateAsync(await form.validateFields());
      close();
    } catch {
      // validation errors render inline; API errors are toasted by the mutation
    }
  };

  return (
    <Flex vertical gap={16}>
      <Flex justify="flex-end">
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setOpen(true)}
        >
          New task
        </Button>
      </Flex>
      <Table<FactoryTask>
        rowKey="number"
        loading={isLoading}
        dataSource={data}
        locale={{
          emptyText: (
            <Empty
              description={
                isError
                  ? errorMessage(error, "Failed to load tasks")
                  : "No tasks yet"
              }
            />
          ),
        }}
        columns={[
          { title: "Task", dataIndex: "title" },
          {
            title: "Status",
            width: 200,
            render: (_, task) => (
              <FactoryStageTag
                status={task.status}
                issueRef={`#${task.number}`}
                issueUrl={task.url}
              />
            ),
          },
          {
            title: "Next step",
            width: 280,
            render: (_, task) => <FactoryActions status={task.status} />,
          },
          {
            title: "Created At",
            width: 190,
            render: (_, task) =>
              dayjs(task.createdAt).format("DD MMM YYYY, hh:mm A"),
          },
        ]}
      />
      <Modal
        title="New task"
        open={open}
        okText="Create and investigate"
        confirmLoading={createTask.isPending}
        onCancel={close}
        onOk={submit}
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ repo: FACTORY_REPOS[0] }}
        >
          <Form.Item name="title" label="Title" rules={[{ required: true, whitespace: true }]}>
            <Input maxLength={200} />
          </Form.Item>
          <Form.Item
            name="description"
            label="What should change?"
            rules={[{ required: true, whitespace: true }]}
          >
            <Input.TextArea rows={6} />
          </Form.Item>
          <Form.Item
            name="repo"
            label="Likely repo"
            extra="Only a starting point. Claude can change all three."
          >
            <Select options={FACTORY_REPOS.map((r) => ({ value: r, label: r }))} />
          </Form.Item>
          <Form.Item
            name="account"
            label="Run on"
            rules={[{ required: true, message: "Pick an account" }]}
          >
            <FactoryAccountSelect />
          </Form.Item>
        </Form>
      </Modal>
    </Flex>
  );
}
