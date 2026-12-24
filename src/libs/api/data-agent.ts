import { Changeset, ChangesetSummary } from "../../types/data-agent";
import { axiosApiInstance } from "../axios-api-Instance";

const BASE = "/data-agent/changesets";

// who is reviewing - recorded on approvals and rejections, as in SEO
const as = (actor?: string) =>
  actor ? { headers: { "x-admin-user": actor } } : undefined;

export const getChangesets = (status?: string) =>
  axiosApiInstance
    .get<{ total: number; items: ChangesetSummary[] }>(BASE, {
      params: status ? { status } : undefined,
    })
    .then((r) => r.data);

export const getChangeset = (id: string) =>
  axiosApiInstance.get<Changeset>(`${BASE}/${id}`).then((r) => r.data);

export const approveChangeset = (
  id: string,
  excludeRowIds: string[],
  actor?: string
) =>
  axiosApiInstance
    .post<Changeset>(`${BASE}/${id}/approve`, { excludeRowIds }, as(actor))
    .then((r) => r.data);

export const rejectChangeset = (id: string, reason: string, actor?: string) =>
  axiosApiInstance
    .post<Changeset>(`${BASE}/${id}/reject`, { reason }, as(actor))
    .then((r) => r.data);

export const proposeUndo = (id: string, actor?: string) =>
  axiosApiInstance
    .post<Changeset>(`${BASE}/${id}/undo`, {}, as(actor))
    .then((r) => r.data);
