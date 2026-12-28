import {
  FactoryAccount,
  FactoryRepo,
  FactoryTask,
} from "../../types/brickchat-feedback";
import { axiosApiInstance } from "../axios-api-Instance";

export interface NewFactoryTask {
  title: string;
  description: string;
  repo: FactoryRepo;
  account: string;
}

export interface FactoryRun {
  issueNumber: number;
  mode: "investigate" | "fix";
  account: string;
  // reply to Claude's questions, posted on the issue before it runs again
  answer?: string;
}

const withLogin = (idToken: string) => ({
  headers: { Authorization: `Bearer ${idToken}` },
});

export const getFactoryAccounts = async (): Promise<FactoryAccount[]> => {
  const { data } = await axiosApiInstance.get<FactoryAccount[]>(
    "/claude-factory/accounts",
  );
  return data;
};

export const getFactoryTasks = async (): Promise<FactoryTask[]> => {
  const { data } = await axiosApiInstance.get<FactoryTask[]>(
    "/claude-factory/tasks",
  );
  return data;
};

export const createFactoryTask = async (
  task: NewFactoryTask,
  idToken: string,
): Promise<{ number: number; started: boolean; error?: string }> => {
  const { data } = await axiosApiInstance.post(
    "/claude-factory/tasks",
    task,
    withLogin(idToken),
  );
  return data;
};

export const startFactoryRun = async (
  { issueNumber, mode, ...body }: FactoryRun,
  idToken: string,
): Promise<{ sessionUrl: string }> => {
  const { data } = await axiosApiInstance.post(
    `/claude-factory/issues/${issueNumber}/${mode}`,
    body,
    withLogin(idToken),
  );
  return data;
};
