import { useAuth0 } from "@auth0/auth0-react";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { FormInstance, notification } from "antd";
import { AxiosError } from "axios";
import { useMemo } from "react";
import { api } from "../libs/api";
import { AdminProjectListParams } from "../libs/api/projects";
import {
  CommunicationPreference,
  LocationFilters,
  ProjectCategories,
  queryKeys,
} from "../libs/constants";
import { queryClient } from "../libs/query-client";
import { Project, ProjectStructure } from "../types/Project";
import { useFetchDevelopers } from "./real-estate-developer-hooks";

export function useGetAdminProjectList(params: AdminProjectListParams) {
  return useQuery({
    queryKey: [queryKeys.projects, "admin-list", params],
    queryFn: () => api.getAdminProjectList(params),
    refetchOnWindowFocus: false,
    // coming back to the page within a minute shows the cached list without
    // refetching
    staleTime: 60 * 1000,
    // changing a filter keeps the current rows on screen until the new ones
    // arrive, instead of emptying the table
    placeholderData: keepPreviousData,
    // picks up report issues still loading on the server, and follows the
    // pipeline runs shown in the table
    refetchInterval: ({ state }) =>
      state.data?.reportIssuesLoaded === false
        ? 15 * 1000
        : state.data?.projects.some((p) => p.pipeline?.status === "running")
        ? 60 * 1000
        : false,
  });
}

export function useDeleteProjectMutation() {
  return useMutation({
    mutationFn: ({ projectId }: { projectId: string }) => {
      return api.deleteProject(projectId);
    },

    onSuccess: () => {
      notification.success({
        message: `Project removed successfully!`,
      });
    },

    onError: (error: AxiosError<any>) => {
      notification.success({
        message: `An unexpected error occurred. Please try again later.`,
      });

      console.log(error);
    },

    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: [queryKeys.projects],
      });
    },
  });
}

export function useCreateProjectMutation() {
  return useMutation({
    mutationFn: (projectData: Partial<Project>) => {
      return api.createProject(projectData);
    },

    onSuccess: (project) => {
      notification.success({
        message: `Project created successfully!`,
      });

      // Generate UI in background after project creation
      api
        .generateProjectUI(project._id, "")
        .then((response) => {
          if (response.data) {
            // Update project with generated UI
            console.log("ui data was generated");
          }
        })
        .catch(console.error);
    },

    onError: (error: AxiosError<any>) => {
      notification.error({
        message: `An unexpected error occurred. Please try again later.`,
      });

      console.log(error);
    },

    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: [queryKeys.projects],
      });
    },
  });
}

export function useGenerateProjectUI() {
  return useMutation({
    mutationFn: ({
      projectId,
      instructions,
    }: {
      projectId: string;
      instructions: string;
    }) => {
      return api.generateProjectUI(projectId, instructions || "");
    },

    onSuccess: () => {
      notification.success({
        message: `Project created successfully!`,
      });
    },

    onError: (error: AxiosError<any>) => {
      notification.error({
        message: `An unexpected error occurred. Please try again later.`,
      });

      console.log(error);
    },
  });
}

export function useUpdateProjectMutation({
  projectId,
  enableToasts = true,
}: {
  projectId: string;
  enableToasts?: boolean;
}) {
  const { user } = useAuth0();

  return useMutation({
    mutationFn: ({ projectData }: { projectData: Partial<Project> }) => {
      return api.updateProject(
        projectId,
        projectData,
        user?.email ? { name: "bkfi-admin", id: user.email } : undefined,
      );
    },

    // Write the mutation's own response straight into the cache instead of
    // invalidating + refetching. Multiple updateProject calls can be in
    // flight at once (e.g. a floor plan upload alongside a unit-config
    // auto-save); an invalidate-triggered refetch has no ordering guarantee
    // against those other in-flight writes, so it can land with a stale
    // snapshot of a field it never touched (like media) and, via the
    // project-details form's full setFieldsValue resync, silently revert
    // that field back to it. Applying each response directly ties the cache
    // update to that specific request's own (already-authoritative) result.
    onSuccess: (updatedProject) => {
      queryClient.setQueryData(
        [queryKeys.getProjectById, projectId],
        updatedProject,
      );

      if (enableToasts) {
        notification.success({
          message: `Project updated successfully!`,
        });
      }
    },

    onError: (error: AxiosError<any>) => {
      notification.error({
        message: `An unexpected error occurred. Please try again later.`,
      });

      console.log(error);
    },

    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: [queryKeys.getAllCorridors],
      });

    },
  });
}

export function useAssignDeveloperToProjectMutation() {
  return useMutation({
    mutationFn: ({
      projectId,
      developerId,
    }: {
      projectId: string;
      developerId: string;
    }) => {
      return api.updateProject(projectId, { info: { developerId } } as Partial<Project>);
    },

    onSuccess: () => {
      notification.success({
        message: `Developer assigned to project successfully!`,
      });
    },

    onError: (error: AxiosError<any>) => {
      notification.error({
        message:
          error.response?.data?.message ||
          `An unexpected error occurred. Please try again later.`,
      });
      console.log(error);
    },

    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: [queryKeys.projects],
      });
    },
  });
}

export function useResolveProjectIssueMutation({
  enableToasts = true,
}: {
  enableToasts?: boolean;
}) {
  return useMutation({
    mutationFn: ({
      projectId,
      issueField,
      resolvedBy,
      resolutionComments,
    }: {
      projectId: string;
      issueField: string;
      resolvedBy: string;
      resolutionComments: string;
    }) => {
      return api.resolveProjectIssue(
        projectId,
        issueField,
        resolvedBy,
        resolutionComments
      );
    },

    onSuccess: () => {
      if (enableToasts) {
        notification.success({
          message: `Project issue resolved successfully!`,
        });
      }
    },

    onError: (error: AxiosError<any>) => {
      notification.error({
        message: `An unexpected error occurred. Please try again later.`,
      });
    },
  });
}

export function useAddStatusCommentMutation({
  enableToasts = true,
}: {
  enableToasts?: boolean;
}) {
  return useMutation({
    mutationFn: ({
      projectId,
      commentText,
    }: {
      projectId: string;
      commentText: string;
    }) => {
      return api.addStatusComment(projectId, commentText);
    },
    onSuccess: () => {
      if (enableToasts) {
        notification.success({ message: `Comment added successfully!` });
      }
    },
    onError: (error: AxiosError<any>) => {
      notification.error({
        message: `Failed to add comment. Please try again.`,
      });
    },
  });
}

export function useEditStatusCommentMutation({
  enableToasts = true,
}: {
  enableToasts?: boolean;
}) {
  return useMutation({
    mutationFn: ({
      projectId,
      commentIndex,
      commentText,
    }: {
      projectId: string;
      commentIndex: number;
      commentText: string;
    }) => {
      return api.editStatusComment(projectId, commentIndex, commentText);
    },
    onSuccess: () => {
      if (enableToasts) {
        notification.success({ message: `Comment updated successfully!` });
      }
    },
    onError: (error: AxiosError<any>) => {
      notification.error({
        message: `Failed to update comment. Please try again.`,
      });
    },
  });
}

export function useToggleStatusCommentResolvedMutation({
  enableToasts = false,
}: {
  enableToasts?: boolean;
}) {
  return useMutation({
    mutationFn: ({
      projectId,
      commentIndex,
      resolved,
    }: {
      projectId: string;
      commentIndex: number;
      resolved: boolean;
    }) => {
      return api.toggleStatusCommentResolved(projectId, commentIndex, resolved);
    },
    onSuccess: () => {
      if (enableToasts) {
        notification.success({ message: `Status updated!` });
      }
    },
    onError: (error: AxiosError<any>) => {
      notification.error({
        message: `Failed to update status. Please try again.`,
      });
    },
  });
}

export function useDeleteStatusCommentMutation({
  enableToasts = true,
}: {
  enableToasts?: boolean;
}) {
  return useMutation({
    mutationFn: ({
      projectId,
      commentIndex,
    }: {
      projectId: string;
      commentIndex: number;
    }) => {
      return api.deleteStatusComment(projectId, commentIndex);
    },
    onSuccess: () => {
      if (enableToasts) {
        notification.success({ message: `Comment deleted successfully!` });
      }
    },
    onError: (error: AxiosError<any>) => {
      notification.error({
        message: `Failed to delete comment. Please try again.`,
      });
    },
  });
}

export function useGenerateScoreCardMutation({
  enableToasts = true,
}: {
  enableToasts?: boolean;
}) {
  return useMutation({
    // The backend re-processes the project's data first, then scores it -
    // only the given pillars (regenerated even if already scored), or every
    // part not yet scored when none are given
    mutationFn: ({
      projectId,
      pillars,
    }: {
      projectId: string;
      pillars?: string[];
    }) => {
      return api.generateScore(projectId, pillars);
    },
    onSuccess: () => {
      if (enableToasts) {
        notification.success({ message: `Score card generation initiated!` });
      }
    },
    onError: (error: AxiosError<any>) => {
      notification.error({ message: error.response?.data?.message || `Failed to generate score card.` });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: [queryKeys.projects] });
    },
  });
}

// price checks written by script-server pricing runs (Manage Scripts >
// Pricing Updates)
export function useGetPriceCheckRuns() {
  return useQuery({
    queryKey: [queryKeys.getPriceCheckRuns],
    queryFn: () => api.getPriceCheckRuns(),
    refetchOnWindowFocus: false,
  });
}

export function useProjectForm(form: FormInstance) {
  const { data: developers = [] } = useFetchDevelopers();

  // memoized so callers can depend on these without re-running every render
  return useMemo(() => buildProjectForm(form), [form]);
}

function buildProjectForm(form: FormInstance) {
  const projectStructure: ProjectStructure = {
    basicInfo: [
      {
        dbField: "name",
        mustHave: true,
        fieldDisplayName: "Name",
        fieldDescription: "The name of the project.",
      },
      {
        dbField: "aliases",
        fieldDisplayName: "Aliases",
        fieldDescription: "Add aliases comma separated",
      },
      {
        dbField: ["location", "mapLink"],
        mustHave: true,
        fieldDisplayName: "Location (Google maps url)",
        fieldDescription:
          "The location of the project identified by Google maps url.",
      },
      {
        dbField: "reraNumber",
        mustHave: true,
        dependencies: [["realTimeStatus", "expectedLaunchDate"]],
        fieldDisplayName: "Rera Number",
        fieldDescription: "Provide relevant details.",
      },
      {
        dbField: ["realTimeStatus", "expectedLaunchDate"],
        mustHave: true,
        dependencies: ["reraNumber"],
        type: "date_month_year",
        fieldDisplayName: "Launch Date",
        fieldDescription: "Month and year of project launch",
      },
      {
        dbField: ["realTimeStatus", "expectedCompletionDate"],
        type: "date_month_year",
        fieldDisplayName: "Expected Completion Date",
        fieldDescription: "Month and year of expected project completion",
      },
      {
        dbField: "otherPhasesRera",
        fieldDisplayName: "Other Phases Rera Numbers",
        fieldDescription:
          "Comma separated list of rera numbers of other phases",
      },
      {
        dbField: "homeType",
        mustHave: true,
        fieldDisplayName: "Home Type",
        fieldDescription: "Provide relevant details",
        type: "multi_select",
        options: [
          { label: "Farmland", value: "farmland" },
          { label: "Plot", value: "plot" },
          { label: "Villa", value: "villa" },
          { label: "Rowhouse", value: "rowhouse" },
          { label: "Villament", value: "villament" },
          { label: "Apartment", value: "apartment" },
          { label: "Penthouse", value: "penthouse" },
        ],
      },
      {
        dbField: "status",
        mustHave: true,
        fieldDisplayName: "Status",
        fieldDescription: "Current status of the project",
        type: "single_select",
        options: [
          { label: "Disabled", value: "disabled" },
          { label: "New", value: "new" },
          { label: "Basic Details Ready", value: "basic-details-ready" },
          { label: "Data Populated", value: "data-populated" },
          { label: "Data Verified", value: "data-verified" },
          { label: "Report Ready", value: "report-ready" },
          { label: "Report Verified", value: "report-verified" },
        ],
      },
    ],
    layout: [
      {
        dbField: ["layout", "unitCount"],
        fieldDisplayName: "Unit Count",
        fieldDescription: "Total number of units in the project",
      },
      {
        dbField: ["layout", "landArea"],
        fieldDisplayName: "Land Area",
        fieldDescription: "Total land area of the project",
      },
      {
        dbField: ["layout", "openArea"],
        fieldDisplayName: "Open Area %",
        fieldDescription: "Percentage of open area in the project",
      },
      {
        dbField: "unitConfigWithPricing",
        type: "unit_config_list",
        fieldDisplayName: "Unit Configurations",
        fieldDescription: "Add or manage unit configurations and pricing",
      }
      
    ],
    otherDetails: [
      {
        dbField: "amenities",
        type: "text",
        fieldDisplayName: "Amenities",
        fieldDescription: "List all amenities separated by comma or newline",
      },
      {
        dbField: "financialPlan",
        type: "text",
        fieldDisplayName: "Financial plan",
        fieldDescription: "Explain financial plan in detail",
      },
      {
        dbField: "externalWebsites",
        type: "external_websites",
        fieldDisplayName: "External websites",
        fieldDescription: "Website for the project.",
      },
      {
        dbField: "expertInfo",
        type: "text",
        fieldDisplayName: "Expert Info",
        fieldDescription: "Any specific expert analysis to be provided",
      },
      {
        dbField: ["realTimeStatus", "projectStalledSince"],
        type: "date_month_year",
        fieldDisplayName: "Project Stalled Since",
        fieldDescription: "Date since when the project has been stalled",
      },
    ],
  };

  const fieldRules = {
    metadata: {
      name: [
        { required: true, message: "Please input the project name!" },
        { max: 100, message: "Name cannot be longer than 100 characters" },
      ],
      location: [
        { required: true, message: "Please input the project location!" },
      ],
      website: [
        { required: true, message: "Please input the project location!" },
        { type: "url", message: "Please enter a valid URL" },
      ],
      homeType: [{ required: true, message: "Please select the Home Type" }],
    },
    land: {},
    info: {
      reraNumber: [
        {
          validator: async (_: unknown, value: string) => {
            const expectedLaunchDate = form.getFieldValue([
              "info",
              "realTimeStatus",
              "expectedLaunchDate",
            ]);
            if (!value && !expectedLaunchDate) {
              throw new Error(
                "Either Rera Number or Launch Date is required",
              );
            }
          },
        },
      ],
      "realTimeStatus.expectedLaunchDate": [
        {
          validator: async (_: unknown, value: string) => {
            const reraNumber = form.getFieldValue(["info", "reraNumber"]);
            if (!value && !reraNumber) {
              throw new Error(
                "Either Rera Number or Launch Date is required",
              );
            }
          },
        },
      ],
    },
  };

  return {
    fieldRules,
    projectFields: projectStructure,
  };
}
