import { useAuth0 } from "@auth0/auth0-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { notification } from "antd";
import { AxiosError } from "axios";
import {
  approveChangeset,
  getChangeset,
  getChangesets,
  proposeUndo,
  rejectChangeset,
} from "../libs/api/data-agent";
import { queryClient } from "../libs/query-client";

const KEY = "data-agent-changesets";
const refresh = () => queryClient.invalidateQueries({ queryKey: [KEY] });

const onError = (error: AxiosError<any>) =>
  notification.error({
    message:
      error.response?.data?.message || error.message || "Something went wrong",
  });

const useActor = () => {
  const { user } = useAuth0();
  return user?.email || user?.name || undefined;
};

export const useChangesets = (status?: string) =>
  useQuery({
    queryKey: [KEY, "list", status],
    queryFn: () => getChangesets(status),
  });

export const useChangeset = (id?: string) =>
  useQuery({
    queryKey: [KEY, "one", id],
    queryFn: () => getChangeset(id!),
    enabled: !!id,
  });

export const useApproveChangeset = () => {
  const actor = useActor();
  return useMutation({
    mutationFn: ({ id, excludeRowIds }: { id: string; excludeRowIds: string[] }) =>
      approveChangeset(id, excludeRowIds, actor),
    onSuccess: refresh,
    onError,
  });
};

export const useRejectChangeset = () => {
  const actor = useActor();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      rejectChangeset(id, reason, actor),
    onSuccess: refresh,
    onError,
  });
};

export const useProposeUndo = () => {
  const actor = useActor();
  return useMutation({
    mutationFn: (id: string) => proposeUndo(id, actor),
    onSuccess: refresh,
    onError,
  });
};
