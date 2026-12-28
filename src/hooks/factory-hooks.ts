import { useMutation, useQuery } from "@tanstack/react-query";
import { notification } from "antd";
import { errorMessage } from "../libs/api-error";
import {
  createFactoryTask,
  FactoryRun,
  getFactoryAccounts,
  getFactoryTasks,
  NewFactoryTask,
  startFactoryRun,
} from "../libs/api/factory";
import { queryKeys } from "../libs/constants";
import { queryClient } from "../libs/query-client";
import { useIdToken } from "./use-id-token";

const refreshFactory = () => {
  queryClient.invalidateQueries({ queryKey: [queryKeys.getFactoryTasks] });
  queryClient.invalidateQueries({ queryKey: [queryKeys.getFactoryStatuses] });
};

export function useFactoryAccounts() {
  return useQuery({
    queryKey: [queryKeys.getFactoryAccounts],
    queryFn: getFactoryAccounts,
    staleTime: 5 * 60 * 1000,
  });
}

// polls while the tab is open, so plans and PRs show up without a reload
export function useFactoryTasks() {
  return useQuery({
    queryKey: [queryKeys.getFactoryTasks],
    queryFn: getFactoryTasks,
    refetchInterval: 60 * 1000,
  });
}

export function useCreateFactoryTaskMutation() {
  const getIdToken = useIdToken();
  return useMutation({
    mutationFn: async (task: NewFactoryTask) =>
      createFactoryTask(task, await getIdToken()),
    onSuccess: ({ number, started, error }) => {
      if (started) {
        notification.success({ message: `Claude is investigating #${number}` });
      } else {
        notification.warning({
          message: `Created #${number}, but Claude didn't start`,
          description: error,
        });
      }
    },
    onError: (error) => {
      notification.error({
        message: errorMessage(error, "Failed to create the task"),
      });
    },
    onSettled: refreshFactory,
  });
}

export function useStartFactoryRunMutation() {
  const getIdToken = useIdToken();
  return useMutation({
    mutationFn: async (run: FactoryRun) =>
      startFactoryRun(run, await getIdToken()),
    onError: (error) => {
      notification.error({
        message: errorMessage(error, "Failed to start Claude"),
      });
    },
    onSettled: refreshFactory,
  });
}
