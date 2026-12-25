import {
  IEmailReachout,
  IEmailTemplate,
  IFeedback,
  IGhostPage,
  IGlossary,
} from "../../types";
import { axiosApiInstance } from "../axios-api-Instance";

export const getAllEmailTemplates = async () => {
  const endpoint = `/marketing/email-templates`;
  return axiosApiInstance.get(endpoint).then((response) => {
    return response.data as IEmailTemplate[];
  });
};

export const createEmailTemplate = async (data: {
  name: string;
  subject?: string;
  html: string;
}) => {
  const endpoint = `/marketing/email-templates`;
  return axiosApiInstance.post(endpoint, data).then((response) => {
    return response.data as IEmailTemplate;
  });
};

export const sendTestEmailTemplate = async (
  id: string,
  data: {
    email: string;
    html?: string;
    subject?: string;
    variables?: Record<string, string>;
  }
) => {
  const endpoint = `/marketing/email-templates/${id}/test`;
  return axiosApiInstance.post(endpoint, data).then((response) => {
    return response.data as { success: boolean; id?: string };
  });
};

export const updateEmailTemplate = async (id: string, html: string) => {
  const endpoint = `/marketing/email-templates/${id}`;
  return axiosApiInstance.put(endpoint, { html }).then((response) => {
    return response.data as IEmailTemplate;
  });
};

export const getAllGlossary = async () => {
  const endpoint = `/marketing?type=glossary`;
  return axiosApiInstance.get(endpoint).then((response) => {
    return response.data as IGlossary[];
  });
};

export const createGlossary = async (glossaryData: Partial<IGlossary>) => {
  const endpoint = `/marketing`;
  return axiosApiInstance.post(endpoint, glossaryData).then((response) => {
    return response.data as IGlossary;
  });
};

export const updateGlossary = async (
  id: string,
  glossaryData: Partial<IGlossary>
) => {
  const endpoint = `/marketing/${id}`;
  return axiosApiInstance.put(endpoint, glossaryData).then((response) => {
    return response.data as IGlossary;
  });
};

export const deleteGlossary = async (id: string) => {
  const endpoint = `/marketing/${id}`;
  return axiosApiInstance.delete(endpoint).then((response) => {
    return response.data;
  });
};

export const getAllEmailReachouts = async () => {
  const endpoint = `/marketing?type=emailReachout`;
  return axiosApiInstance.get(endpoint).then((response) => {
    return response.data as IEmailReachout[];
  });
};

export const getAllFeedbacks = async () => {
  const endpoint = `/marketing/feedback`;
  return axiosApiInstance.get(endpoint).then((response) => {
    return response.data as IFeedback[];
  });
};

export const getGhostGlossaryPages = async (tag = 'glossary'): Promise<IGhostPage[]> => {
  const endpoint = `/marketing/ghost-pages?tag=${tag}`;

  try {
    const response = await axiosApiInstance.get(endpoint);
    return response.data || [];
  } catch (error) {
    console.error("Error fetching Ghost pages:", error);
    return [];
  }
};

// ------------------------------------------------------- Email metrics
// Resend webhook events per email template (services:
// /marketing/emails/stats and /marketing/emails/messages). Rates are
// percentages: delivery and bounce of sent; open, click and complaint of
// delivered; click-to-open of opened. null when there's nothing to divide by.

export interface EmailMetricCounts {
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  bounced: number;
  complained: number;
  failed: number;
  totalOpens: number;
  totalClicks: number;
  deliveryRate: number | null;
  openRate: number | null;
  clickRate: number | null;
  clickToOpenRate: number | null;
  bounceRate: number | null;
  complaintRate: number | null;
}

export interface EmailTemplateMetrics extends EmailMetricCounts {
  template: string | null; // null: untagged emails (sent before tracking)
  lastSentAt: string | null;
}

export interface EmailMetricsResponse {
  rows: EmailTemplateMetrics[];
  totals: EmailMetricCounts;
}

export interface EmailMetricsMessage {
  _id: string;
  resendId: string;
  template: string | null;
  category: "template" | "test" | "unknown";
  to: string[];
  subject?: string;
  sentAt?: string;
  deliveredAt?: string;
  delayedAt?: string;
  openedAt?: string;
  clickedAt?: string;
  bouncedAt?: string;
  complainedAt?: string;
  failedAt?: string;
  openCount: number;
  clickCount: number;
  clicks: { link: string | null; at: string }[];
  bounce?: { type?: string | null; subType?: string | null; message?: string | null };
}

export interface EmailMetricsFilter {
  days?: number; // emails sent in the last N days; all time without it
  includeTest?: boolean;
}

const metricsParams = ({ days, includeTest }: EmailMetricsFilter) => ({
  ...(days ? { days } : {}),
  ...(includeTest ? { includeTest: true } : {}),
});

export const getEmailMetrics = async (filter: EmailMetricsFilter) => {
  const response = await axiosApiInstance.get<EmailMetricsResponse>("/marketing/emails/stats", {
    params: metricsParams(filter),
  });
  return response.data;
};

export const getEmailMetricsMessages = async (template: string | null, filter: EmailMetricsFilter) => {
  const response = await axiosApiInstance.get<EmailMetricsMessage[]>("/marketing/emails/messages", {
    params: { ...metricsParams(filter), ...(template ? { template } : {}), limit: 100 },
  });
  return response.data;
};
