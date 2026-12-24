import { Changeset, ChangesetRowResult, ChangesetSummary } from "../../types/data-agent";

type Label = { label: string; color: string; help: string };

export const changesetLabel = (c: Changeset | ChangesetSummary): Label => {
  const reverted = c.revert?.status === "applied";
  if (reverted) {
    return { label: "Reverted", color: "default", help: "Applied, then put back to the old values." };
  }
  switch (c.status) {
    case "proposed":
      return { label: "Needs review", color: "blue", help: "Nothing has changed yet." };
    case "applying":
      return { label: "Applying…", color: "orange", help: "Being saved right now." };
    case "applied":
      return { label: "Applied", color: "green", help: "Every change was saved." };
    case "partially-applied":
      return { label: "Partly applied", color: "gold", help: "Some changes were saved, others were skipped." };
    case "failed":
      return { label: "Not applied", color: "red", help: "None of the changes could be saved." };
    case "rejected":
      return { label: "Rejected", color: "default", help: "Nothing was changed." };
  }
};

export const ROW_RESULT: Record<ChangesetRowResult, Label> = {
  pending: { label: "Waiting", color: "blue", help: "Not reviewed yet." },
  applied: { label: "Saved", color: "green", help: "This change was saved." },
  excluded: { label: "Left out", color: "default", help: "Unticked by the reviewer." },
  conflict: {
    label: "Skipped",
    color: "orange",
    help: "Someone changed this value after it was suggested, so it wasn't overwritten.",
  },
  failed: { label: "Failed", color: "red", help: "This change couldn't be saved." },
  rejected: { label: "Rejected", color: "default", help: "The changeset was rejected." },
};

const FIELD_LABELS: Record<string, string> = {
  "info.reraNumber": "RERA number",
  "info.aliases": "Other names",
  "info.amenities": "Amenities",
  "info.externalWebsites": "Websites",
  "info.location.mapLink": "Map link",
  "info.homeType": "Home type",
};

export const fieldLabel = (field: string) => {
  if (FIELD_LABELS[field]) return FIELD_LABELS[field];
  const layout = /^info\.layout\.(.+)$/.exec(field);
  if (layout) {
    return `Layout: ${layout[1].replace(/([A-Z])/g, " $1").toLowerCase()}`;
  }
  return field;
};
