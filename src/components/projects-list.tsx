import {
  CheckCircleOutlined,
  CommentOutlined,
  CopyOutlined,
  DeleteOutlined,
  EditOutlined,
  FileTextOutlined,
  StarFilled,
  SyncOutlined,
} from "@ant-design/icons";
import {
  Button,
  Checkbox,
  Col,
  Flex,
  Form,
  Input,
  List,
  MenuProps,
  Modal,
  notification,
  Row,
  Spin,
  Table,
  TableColumnType,
  TableProps,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import React, { useEffect, useState } from "react";
import { COLORS } from "../theme/colors";

import { useAuth0 } from "@auth0/auth0-react";
import ReactJson from "react-json-view";
import { Link, useNavigate } from "react-router-dom";
import {
  useAddStatusCommentMutation,
  useDeleteProjectMutation,
  useDeleteStatusCommentMutation,
  useEditStatusCommentMutation,
  useGetAdminProjectList,
  useResolveProjectIssueMutation,
  useToggleStatusCommentResolvedMutation,
} from "../hooks/project-hooks";
import { useGetReraProjectById } from "../hooks/rera-projects-hooks";
import { useDevice } from "../hooks/use-device";
import { useReportGeneration } from "../hooks/use-report-generation";
import {
  AdminProjectList,
  runProjectPipeline,
  updateProject,
} from "../libs/api/projects";
import { GenerateScoreCardModal } from "./brick360/generate-score-card-modal";
import { ReportRunAlert } from "./brick360/report-run-alert";
import { brickfiAppUrl, queryKeys } from "../libs/constants";
import { queryClient } from "../libs/query-client";
import { FONT_SIZES } from "../theme/font-sizes";
import { AdminListProject, IMedia, Project } from "../types/Project";
import { AVGSQFTRateDisplay } from "./common/avg-sqft-rate-display";
import { ColumnSearch } from "./common/column-search";
import { DeletePopconfirm } from "./common/delete-popconfirm";
import DynamicReactIcon from "./common/dynamic-react-icon";
import { JsonProjectImport } from "./json-project-import";
import { Loader } from "./common/loader";
const { Search } = Input;

const RESOLVABLE_ISSUE_FIELDS = [
  "Project Density",
  "Open Area",
  "Sqft Pricing",
];

const PROJECT_TABS = [
  { key: "ready-to-onboard", label: "To Onboard" },
  { key: "data-populated", label: "Data Populated" },
  { key: "report-pending", label: "Report Pending" },
  { key: "report-ready", label: "Report Ready" },
];

// the statuses the generate-score endpoint accepts
const REPORT_STATUSES = ["data-verified", "report-ready", "report-verified"];

// what can be moved to report-ready
const MOVABLE_STATUSES = ["data-populated", "data-verified"];

// the column filters and searches, by column key - applied by the endpoint,
// since the table only has the top rows
type ListFilters = Parameters<
  NonNullable<TableProps<AdminListProject>["onChange"]>
>[1];

export const ProjectsList: React.FC = () => {
  const { isMobile } = useDevice();

  const [searchKeyword, setSearchKeyword] = useState<string>("");
  const [activeTab, setActiveTab] = useState<string>("");
  const [filters, setFilters] = useState<ListFilters>({});
  // what the Table is keyed by - changed to clear its column filters
  const [tableKey, setTableKey] = useState(0);
  const [scoreCardModalOpen, setScoreCardModalOpen] = useState(false);
  const [startingPipeline, setStartingPipeline] = useState(false);
  const [movingToReportReady, setMovingToReportReady] = useState(false);
  const { reportRun, generateReports, dismissReportRun } =
    useReportGeneration();
  const [projectIssuesSelected, setProjectIssuesSelected] = useState<{
    issues: any[];
    projectName: string;
    projectId: string;
  }>();
  const [selectedIssueToResolve, setsSelectedIssueToResolve] = useState<any>();
  const [selectedReraProject, setSelectedReraProject] = useState<{
    projectName: string;
    reraProjectId?: string;
  }>();
  // fetched only when the RERA modal is opened (enabled on a non-empty id)
  const { data: selectedReraData, isLoading: isReraDataLoading } =
    useGetReraProjectById(selectedReraProject?.reraProjectId ?? "");

  const resolveProjectIssue = useResolveProjectIssueMutation({
    enableToasts: true,
  });
  const [resolveIssueForm] = Form.useForm();
  const [selectedProjectForStatusComment, setSelectedProjectForStatusComment] =
    useState<{ projectId: string; projectName: string; statusComment?: any }>();
  const [statusCommentForm] = Form.useForm();
  const [editingCommentIndex, setEditingCommentIndex] = useState<number | null>(
    null,
  );

  const addCommentMutation = useAddStatusCommentMutation({
    enableToasts: true,
  });
  const editCommentMutation = useEditStatusCommentMutation({
    enableToasts: true,
  });
  const toggleResolvedMutation = useToggleStatusCommentResolvedMutation({
    enableToasts: false,
  });
  const deleteCommentMutation = useDeleteStatusCommentMutation({
    enableToasts: true,
  });
  const [selectedProjectIds, setSelectedProjectIds] = useState<React.Key[]>(
    [],
  );
  const { user } = useAuth0();

  // Helper to update specific project in cache without refetching - in every
  // cached list, since each filter combination is cached under its own key
  const updateProjectInCache = (projectId: string, statusComment: any) => {
    queryClient.setQueriesData<AdminProjectList>(
      { queryKey: [queryKeys.projects, "admin-list"] },
      (oldData) =>
        oldData && {
          ...oldData,
          projects: oldData.projects.map((project) =>
            project._id === projectId
              ? { ...project, info: { ...project.info, statusComment } }
              : project,
          ),
        },
    );
  };

  const filterParam = (columnKey: string) =>
    filters[columnKey]?.join(",") || undefined;

  // projectsLoading (any fetch, including a background refresh) only drives
  // the search box's spinner; the table only covers its rows on the first
  // load, or while showing the previous filter's rows (placeholder data)
  const {
    data: projectList,
    isFetching: projectsLoading,
    isLoading: isProjectsFirstLoad,
    isPlaceholderData: isShowingPreviousProjects,
    refetch: refetchProjects,
  } = useGetAdminProjectList({
    tab: activeTab || undefined,
    keyword: searchKeyword || undefined,
    name: filterParam("name"),
    developer: filterParam("developer"),
    homeTypes: filterParam("homeType"),
    issues: filterParam("internalChecks"),
  });
  const projects = projectList?.projects;

  const deleteProjectMutation = useDeleteProjectMutation();

  const handleDelete = async ({
    projectId,
  }: {
    projectId: string;
  }): Promise<void> => {
    deleteProjectMutation.mutate({ projectId: projectId });
  };

  const columns: TableColumnType<AdminListProject>[] = [
    {
      title: "Project Name",
      dataIndex: ["info", "name"],
      key: "name",
      sorter: (a, b) => a.info.name.localeCompare(b.info.name),
      sortDirections: ["descend"],
      showSorterTooltip: false,
      ...ColumnSearch(["info", "name"]),
      render: (name: string, record: AdminListProject, index: number) => (
        <Flex
          style={{
            padding: 2,
          }}
          gap={1}
          align="center"
        >
          <Tag bordered={false} style={{ minWidth: 28, textAlign: "center" }}>
            {index + 1}
          </Tag>
          <Tag>
            <Flex gap={4} align="center">
              <Tooltip title={name}>
                <Typography.Text>
                  {name.length > 20 ? `${name.substring(0, 20)}..` : name}
                </Typography.Text>
              </Tooltip>
              {record.info.reraNumber?.trim() ? (
                <Tooltip
                  title={
                    <>
                      <Typography.Text copyable style={{ color: "inherit" }}>
                        {record.info.reraNumber}
                      </Typography.Text>
                      {record.info.reraProjectId ? (
                        <div>Click the icon for the RERA details</div>
                      ) : null}
                    </>
                  }
                >
                  <Button
                    size="small"
                    aria-label="RERA"
                    onClick={() => {
                      if (!record.info.reraProjectId) return;
                      setSelectedReraProject({
                        projectName: record.info.name,
                        // the modal fetches the full record by this id
                        reraProjectId: (record.info.reraProjectId as any)._id,
                      });
                    }}
                    style={{
                      width: 16,
                      minWidth: 16,
                      height: 16,
                      padding: 0,
                      border: "none",
                      borderRadius: 3,
                      background: "#595959",
                      color: "white",
                      fontSize: 10,
                      fontWeight: 700,
                      cursor: record.info.reraProjectId ? "pointer" : "default",
                    }}
                  >
                    R
                  </Button>
                </Tooltip>
              ) : null}
              <Typography.Text
                copyable={{
                  text: record._id,
                  icon: <CopyOutlined />,
                  tooltips: false,
                }}
              ></Typography.Text>

              {record.info?.location?.lat && record.info?.location?.lng && (
                <span
                  style={{ cursor: "pointer", marginTop: "5px" }}
                  onClick={(e) => {
                    e.stopPropagation();
                    window.open(
                      `https://www.google.com/maps?q=${record.info.location.lat},${record.info.location.lng}`,
                      "_blank",
                    );
                  }}
                >
                  <DynamicReactIcon
                    color={COLORS.textColorDark}
                    iconName="IoNavigateCircleSharp"
                    iconSet="io5"
                    size={20}
                  />
                </span>
              )}
            </Flex>
          </Tag>
        </Flex>
      ),
    },
    {
      title: "Status",
      dataIndex: ["info", "status"],
      key: "status",
      render: (status: string, record: AdminListProject) => (
        <Flex align="center">
          <Tag style={{ textTransform: "capitalize" }}>
            {status.replace(/-/g, " ")}
          </Tag>
          {record.reportExists ? (
            <Tooltip
              title={
                status === "report-verified"
                  ? "Open report (verified)"
                  : "Open report"
              }
            >
              <a
                href={`${brickfiAppUrl}/app/brick360/${record.lvnzyProjectId}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: "flex", marginRight: 8 }}
              >
                <DynamicReactIcon
                  iconName="TbView360Number"
                  iconSet="tb"
                  size={22}
                  color={
                    status === "report-verified"
                      ? COLORS.greenIdentifier
                      : COLORS.textColorDark
                  }
                />
              </a>
            </Tooltip>
          ) : null}
          {record.pipeline?.status === "running" ? (
            <Tag color="processing" icon={<SyncOutlined spin />}>
              {record.pipeline.milestone || "Pipeline queued"}
            </Tag>
          ) : null}
          {record.pipeline?.status === "error" ? (
            <Tooltip
              title={record.pipeline.errors.map(({ milestone, error }) => (
                <div key={milestone}>
                  {milestone}: {error}
                </div>
              ))}
            >
              <Tag color="error">Pipeline failed</Tag>
            </Tooltip>
          ) : null}
        </Flex>
      ),
    },

    {
      title: "Developer",
      dataIndex: ["info", "developerId", "name"],
      key: "developer",
      filters: [
        { text: "Developer Present", value: "present" },
        { text: "Developer Not Present", value: "absent" },
        { text: "Developer Partner", value: "partner" },
      ],
      render: (name: string | undefined, record: AdminListProject) => (
        <Flex gap={4} align="center">
          {name}
          {(record.info.developerId as any)?.brkfiStatus?.isPartner ? (
            <Tooltip title="Developer Partner">
              <StarFilled style={{ color: COLORS.yellowIdentifier }} />
            </Tooltip>
          ) : null}
        </Flex>
      ),
    },
    {
      title: "Sqft Rate",
      dataIndex: ["info", "rate"],
      key: "averageSqftRate",
      width: "150px",
      responsive: ["lg", "xl"],

      sorter: (a: any, b: any) => {
        const getRate = (record: any) => {
          if (!record?.minimumUnitCost || !record?.minimumUnitSize) return 0;
          const cost = Number(record.minimumUnitCost);
          const size = Number(record.minimumUnitSize);
          if (isNaN(cost) || isNaN(size) || size <= 0) return 0;
          return Math.round(cost / size);
        };
        return getRate(a) - getRate(b);
      },

      render: (details: any, record: AdminListProject) => {
        return (
          <AVGSQFTRateDisplay
            details={details}
            record={record}
            projects={projects}
          />
        );
      },
    },
    {
      title: "Media",
      dataIndex: "media",
      key: "media",
      width: "200px",
      responsive: ["lg", "xl"],

      render: (record: IMedia[]) => {
        const mediaByTag: {
          [key: string]: { images: IMedia[]; videos: number };
        } = {};

        record.forEach((media) => {
          let tags =
            media.type === "image" ? media.image?.tags : media.video?.tags;
          tags = tags && tags.length ? tags : ["all"];
          tags?.forEach((tag: string) => {
            if (!mediaByTag[tag]) {
              mediaByTag[tag] = { images: [], videos: 0 };
            }
            if (media.type === "image") {
              mediaByTag[tag].images.push(media);
            } else if (media.type === "video") {
              mediaByTag[tag].videos++;
            }
          });
        });

        return (
          <Flex style={{ maxWidth: 200 }} wrap="wrap" gap={2}>
            {Object.entries(mediaByTag)
              .filter(
                ([_, counts]) => counts.images.length > 0 || counts.videos > 0,
              )
              .map(([tag, counts]) => (
                <Tooltip
                  key={tag}
                  title={
                    <Flex
                      wrap="wrap"
                      gap={8}
                      style={{ height: 200, overflowY: "scroll" }}
                    >
                      {counts.images.map((image, index) => (
                        <img
                          key={index}
                          src={image.image?.url}
                          alt={tag}
                          style={{
                            height: 125,
                            objectFit: "cover",
                            borderRadius: 4,
                          }}
                        />
                      ))}
                    </Flex>
                  }
                >
                  <Tag
                    style={{
                      fontSize: 10,
                      padding: "4px 6px",
                      height: 20,
                      lineHeight: "100%",
                      margin: 0,
                    }}
                  >
                    {tag} ({counts.images.length + counts.videos})
                  </Tag>
                </Tooltip>
              ))}
          </Flex>
        );
      },
      sorter: (a: any, b: any) => {
        const aTotalCount = a.media.length;
        const bTotalCount = b.media.length;
        return aTotalCount - bTotalCount;
      },
    },

    {
      title: "Home Types",
      dataIndex: ["info", "homeType"],
      key: "homeType",
      width: "200px",
      responsive: ["lg", "xl"],
      sorter: (a, b) => {
        const aTypes = a.info.homeType || [];
        const bTypes = b.info.homeType || [];
        return aTypes.join(",").localeCompare(bTypes.join(","));
      },
      sortDirections: ["ascend", "descend"],
      render: (homeType: string[]) => {
        if (!homeType || !homeType.length) return "-";
        return (
          <Flex gap={4} wrap="wrap">
            {homeType.map((type, index) => (
              <Tag key={index}>
                {type.charAt(0).toUpperCase() + type.slice(1)}
              </Tag>
            ))}
          </Flex>
        );
      },
      filters: [
        { text: "Apartment", value: "apartment" },
        { text: "Farmland", value: "farmland" },
        { text: "House", value: "house" },
        { text: "Penthouse", value: "penthouse" },
        { text: "Plot", value: "plot" },
        { text: "Rowhouse", value: "rowhouse" },
        { text: "Villa", value: "villa" },
        { text: "Villament", value: "villament" },
      ],
    },
    {
      title: "Issues",
      dataIndex: "internalChecks",
      key: "internalChecks",
      filters: [
        { text: "Data Issues", value: "data-issues" },
        { text: "Report Issues", value: "report-issues" },
        { text: "Data Warnings", value: "data-warnings" },
      ],
      render: (internalChecks: any, record: AdminListProject) => {
        // what the report is missing - shown next to the checks
        const reportIssues = record.reportIssues.map((part) => ({
          field: "Report",
          issue: `${part} missing`,
          severity: 5,
          isReportIssue: true,
        }));
        const checks = internalChecks?.checks || [];
        const neverChecked = !internalChecks?.lastChecked;
        if (!checks.length && !reportIssues.length) {
          return neverChecked ? (
            <Tag icon={<SyncOutlined />}></Tag>
          ) : (
            <Tag icon={<CheckCircleOutlined />} color="success">
              All Ok
            </Tag>
          );
        }
        const resolvedIssues = checks.filter(
          (c: any) => c.resolved,
        );
        const severeIssues = checks.filter(
          (c: any) => !c.resolved && c.severity == 5,
        );
        const nonSevereIssues = checks.filter(
          (c: any) => !c.resolved && c.severity < 5,
        );
        const getIssuesLabel = (
          issues: any[],
          color: string,
          label = "",
        ) => {
          return (
            <Tag
              onClick={() => {
                setProjectIssuesSelected({
                  projectId: record._id,
                  projectName: record.info.name,
                  issues: issues,
                });
              }}
              style={{ cursor: "pointer" }}
              color={color}
              bordered={false}
            >
              {label}
              {issues.length}
            </Tag>
          );
        };
        return (
          <Flex wrap gap={4}>
            {reportIssues.length
              ? getIssuesLabel(reportIssues, "error", "Report: ")
              : null}
            {resolvedIssues.length
              ? getIssuesLabel(resolvedIssues, "default")
              : null}
            {severeIssues.length ? getIssuesLabel(severeIssues, "error") : null}
            {nonSevereIssues.length
              ? getIssuesLabel(nonSevereIssues, "warning")
              : null}
          </Flex>
        );
      },
    },

    {
      title: "Date Updated",
      dataIndex: "updatedAt",
      sorter: (a, b) =>
        new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime(),
      key: "updatedAt",
      render: (date: string) => new Date(date).toLocaleDateString(),
    },
    {
      title: "",
      align: "right",
      dataIndex: "_id",
      key: "_id",

      render: (id: string, record: AdminListProject) => {
        const hasComments =
          record.info?.statusComment?.comments &&
          record.info.statusComment.comments.length > 0;
        const allCommentsResolved =
          hasComments &&
          record.info.statusComment!.comments.every((c) => c.resolved === true);

        const shouldGreyIcon = hasComments && allCommentsResolved;

        return (
          <Flex gap={8} justify="end" align="center">
            {record.lvnzyProjectId && (
              <>
                <Tooltip title="Edit Report">
                  <Link
                    to={`/brick360/${record.lvnzyProjectId}`}
                    target="_blank"
                  >
                    <Button
                      type="link"
                      icon={
                        <EditOutlined style={{ color: COLORS.textColorDark }} />
                      }
                    />
                  </Link>
                </Tooltip>
                <Tooltip title="Report Data">
                  <Link
                    to={`/brick360Data/${record.lvnzyProjectId}`}
                    target="_blank"
                  >
                    <Button
                      type="link"
                      icon={
                        <FileTextOutlined
                          style={{ color: COLORS.textColorDark }}
                        />
                      }
                    />
                  </Link>
                </Tooltip>
              </>
            )}

            {/* <Tooltip title="Manage Status Comments">
              <Button
                type="link"
                shape="default"
                icon={
                  <DynamicReactIcon
                    color={
                      !hasComments
                        ? COLORS.textColorDark
                        : shouldGreyIcon
                          ? COLORS.greenIdentifier
                          : COLORS.yellowIdentifier
                    }
                    iconName={
                      !hasComments
                        ? "BiCommentAdd"
                        : shouldGreyIcon
                          ? "BiSolidCommentCheck"
                          : "BiSolidCommentDots"
                    }
                    iconSet="bi"
                  ></DynamicReactIcon>
                }
                onClick={() =>
                  setSelectedProjectForStatusComment({
                    projectId: id,
                    projectName: record.info.name,
                    statusComment: record.info.statusComment,
                  })
                }
              />
            </Tooltip> */}

            <Tooltip title="Edit Project">
              <Button
                type="link"
                shape="default"
                icon={
                  <DynamicReactIcon
                    iconName="FaRegEdit"
                    iconSet="fa"
                    color={COLORS.textColorDark}
                  />
                }
                onClick={() => window.open(`/projects/${id}/edit`, "_blank")}
              />
            </Tooltip>

            <DeletePopconfirm
              handleOk={() => handleDelete({ projectId: id })}
              isLoading={deleteProjectMutation.isPending}
              title="Delete"
              description="Are you sure you want to delete this project"
            >
              <Tooltip
                title={
                  ["report-verified", "report-ready", "data-verified"].includes(
                    record.info.status,
                  )
                    ? "Project cannot be deleted"
                    : ""
                }
              >
                <Button
                  type="link"
                  shape="default"
                  disabled={[
                    "report-verified",
                    "report-ready",
                    "data-verified",
                  ].includes(record.info.status)}
                  icon={
                    <DynamicReactIcon
                      iconName="RiDeleteBin2Line"
                      iconSet="ri"
                      color={
                        [
                          "report-verified",
                          "report-ready",
                          "data-verified",
                        ].includes(record.info.status)
                          ? COLORS.textColorLight
                          : COLORS.textColorDark
                      }
                    />
                  }
                ></Button>
              </Tooltip>
            </DeletePopconfirm>
          </Flex>
        );
      },
    },
  ];

  const [isJsonImportModalOpen, setIsJsonImportModalOpen] = useState(false);

  const items: MenuProps["items"] = [
    {
      key: "1",
      label: <Link to="/projects/create">Create From Scratch</Link>,
    },
    {
      key: "2",
      disabled: true,
      onClick: () => {
        setIsJsonImportModalOpen(true);
      },
      label: "Create From JSON",
    },
  ];

  // only the ticked projects still in the list
  const selectedProjects = (projects || []).filter((p) =>
    selectedProjectIds.includes(p._id),
  );
  const reportable = selectedProjects.filter((p) =>
    REPORT_STATUSES.includes(p.info.status),
  );
  const movableToReportReady = selectedProjects.filter((p) =>
    MOVABLE_STATUSES.includes(p.info.status),
  );

  const handleGenerateReports = async (pillars: string[]) => {
    setScoreCardModalOpen(false);
    const succeeded = await generateReports(
      Object.fromEntries(reportable.map((p) => [p._id, p.info.name])),
      pillars,
    );
    if (succeeded) setSelectedProjectIds([]);
  };

  const startPipeline = async () => {
    setStartingPipeline(true);
    const results = await Promise.allSettled(
      selectedProjects.map((p) => runProjectPipeline(p._id)),
    );
    setStartingPipeline(false);

    const failures = selectedProjects.flatMap((project, i) => {
      const result = results[i];
      return result.status === "rejected"
        ? [{ project, reason: result.reason }]
        : [];
    });
    const startedCount = selectedProjects.length - failures.length;
    if (startedCount) {
      notification.success({
        message: `Pipeline started for ${startedCount} project(s)`,
      });
    }
    if (failures.length) {
      notification.error({
        message: `Couldn't start the pipeline for ${failures.length} project(s)`,
        description: failures.map(({ project, reason }) => (
          <div key={project._id}>
            {project.info.name}:{" "}
            {reason?.response?.data?.message || reason?.message}
          </div>
        )),
      });
    }
    // failed ones stay ticked, to retry
    setSelectedProjectIds(failures.map(({ project }) => project._id));
    refetchProjects();
  };

  const confirmStartPipeline = () => {
    const checksOnly = selectedProjects.filter(
      (p) => p.info.status !== "basic-details-ready",
    ).length;
    Modal.confirm({
      title: "Run Pipeline",
      content: (
        <>
          <div>
            Run the pipeline for {selectedProjects.length} project(s), in the
            background?
          </div>
          {checksOnly ? (
            <div>
              {checksOnly} not in Basic Details Ready: scraping is skipped, only
              the checks run.
            </div>
          ) : null}
        </>
      ),
      okText: "Run",
      // not returned, so the dialog closes right away
      onOk: () => {
        startPipeline();
      },
    });
  };

  const moveToReportReady = async () => {
    setMovingToReportReady(true);
    const results = await Promise.allSettled(
      movableToReportReady.map((p) =>
        updateProject(p._id, {
          info: { status: "report-ready" },
        } as Partial<Project>),
      ),
    );
    setMovingToReportReady(false);

    const failed = movableToReportReady.filter(
      (_, i) => results[i].status === "rejected",
    );
    const movedCount = movableToReportReady.length - failed.length;
    if (movedCount) {
      notification.success({
        message: `${movedCount} project(s) moved to Report Ready`,
      });
    }
    if (failed.length) {
      notification.error({
        message: `Couldn't move ${failed.length} project(s)`,
        description: failed.map((p) => p.info.name).join(", "),
      });
    }
    // failed ones stay ticked, to retry
    setSelectedProjectIds(failed.map((p) => p._id));
    refetchProjects();
  };

  const confirmMoveToReportReady = () => {
    const notEligible = selectedProjects.filter(
      (p) => !movableToReportReady.includes(p),
    );
    Modal.confirm({
      title: "Move to Report Ready",
      content: (
        <>
          <div>
            {movableToReportReady.length
              ? `Move ${movableToReportReady.length} project(s) to Report Ready?`
              : "None of the selected projects can be moved."}
          </div>
          {notEligible.length ? (
            <div style={{ marginTop: 12 }}>
              <Typography.Text strong>
                Not eligible ({notEligible.length})
              </Typography.Text>
              <div style={{ maxHeight: 240, overflowY: "auto" }}>
                {notEligible.map((p) => (
                  <div key={p._id}>
                    {p.info.name}{" "}
                    <Typography.Text type="secondary">
                      ({p.info.status.replace(/-/g, " ")})
                    </Typography.Text>
                  </div>
                ))}
              </div>
              <Typography.Text type="secondary">
                Only Data Populated and Data Verified projects can be moved.
              </Typography.Text>
            </div>
          ) : null}
        </>
      ),
      okText: "Move",
      okButtonProps: { disabled: !movableToReportReady.length },
      onOk: moveToReportReady,
    });
  };

  return (
    <>
      <Row
        justify="space-between"
        align="top"
        style={{ marginBottom: 20, padding: "0 10px" }}
      >
        <Col>
          <Flex vertical gap={12}>
            <Flex gap={8}>
              <Search
                loading={projectsLoading}
                placeholder="Search for a project"
                allowClear
                onChange={(e) => {
                  const value = e.target.value;
                  if (value === "") {
                    setSearchKeyword("");
                  }
                }}
                onSearch={(value: string) => {
                  setSearchKeyword(value);
                  setActiveTab("");
                  setFilters({});
                  setTableKey((key) => key + 1);
                }}
                enterButton="Search"
                style={{ width: 300 }}
              />
              <Flex gap={4} align="center">
                {PROJECT_TABS.map(({ key, label }) => (
                  <Tag.CheckableTag
                    key={key}
                    checked={activeTab === key}
                    // clicking the active one goes back to every project
                    onChange={(checked) => setActiveTab(checked ? key : "")}
                    style={{
                      padding: "4px 12px",
                      fontSize: 14,
                      borderRadius: 16,
                      border: `1px solid ${COLORS.borderColorDark}`,
                    }}
                  >
                    {label}
                    {projectList ? ` (${projectList.tabCounts[key] || 0})` : ""}
                  </Tag.CheckableTag>
                ))}
              </Flex>
            </Flex>

           
          </Flex>
        </Col>

        <Col>
          <Flex gap={8}>
            <Tooltip
              title={
                selectedProjects.length
                  ? undefined
                  : "Select projects first"
              }
            >
              <Button
                disabled={!selectedProjects.length}
                loading={startingPipeline}
                onClick={confirmStartPipeline}
              >
                Run Pipeline
                {selectedProjects.length ? ` (${selectedProjects.length})` : ""}
              </Button>
            </Tooltip>
            <Button
              disabled={!selectedProjects.length || !!reportRun?.running}
              loading={movingToReportReady}
              onClick={confirmMoveToReportReady}
            >
              Move to Report Ready
            </Button>
            <Tooltip
              title={
                reportable.length
                  ? undefined
                  : "Select projects in Data Verified, Report Ready or Report Verified status"
              }
            >
              <Button
                disabled={!reportable.length}
                loading={!!reportRun?.running}
                onClick={() => setScoreCardModalOpen(true)}
              >
                Generate Reports
                {reportable.length ? ` (${reportable.length})` : ""}
              </Button>
            </Tooltip>
            <Button
              type="primary"
              onClick={() => {
                window.open("/projects/create");
              }}
            >
              Create New Project
            </Button>
          </Flex>
        </Col>
      </Row>

      {reportRun ? (
        <ReportRunAlert reportRun={reportRun} onClose={dismissReportRun} />
      ) : null}

      <Typography.Text
        style={{ display: "block", padding: "0 10px", marginBottom: 8 }}
      >
        {isProjectsFirstLoad || isShowingPreviousProjects
          ? ".."
          : `Showing ${projects?.length || 0} of ${projectList?.total || 0} projects, most urgent first`}
      </Typography.Text>

      <Table
        key={tableKey}
        dataSource={projects}
        columns={columns}
        rowKey="_id"
        onChange={(_pagination, tableFilters, _sorter, { action }) => {
          if (action === "filter") setFilters(tableFilters);
        }}
        rowSelection={{
          selectedRowKeys: selectedProjectIds,
          onChange: (keys) => setSelectedProjectIds(keys),
          getCheckboxProps: (record) => ({
            disabled:
              !!reportRun?.running ||
              startingPipeline ||
              record.pipeline?.status === "running",
          }),
        }}
        loading={isProjectsFirstLoad || isShowingPreviousProjects}
        pagination={false}
      />
      <JsonProjectImport
        isModalOpen={isJsonImportModalOpen}
        setIsModalOpen={setIsJsonImportModalOpen}
      />
      <GenerateScoreCardModal
        open={scoreCardModalOpen}
        subject={
          reportable.length === 1
            ? reportable[0].info.name
            : `${reportable.length} projects`
        }
        multiple={reportable.length > 1}
        onGenerate={handleGenerateReports}
        onCancel={() => setScoreCardModalOpen(false)}
      />
      <Modal
        title={projectIssuesSelected?.projectName}
        open={!!projectIssuesSelected}
        onOk={() => {
          setProjectIssuesSelected(undefined);
        }}
        onCancel={() => {
          setProjectIssuesSelected(undefined);
        }}
        footer={null}
      >
        {projectIssuesSelected && projectIssuesSelected.issues ? (
          <Flex vertical gap={8} style={{ marginTop: 16 }}>
            {projectIssuesSelected.issues.map((i: any) => {
              return (
                <Flex
                  style={{
                    paddingBottom: 8,
                    borderBottom: "1px solid",
                    borderColor: COLORS.borderColorDark,
                  }}
                  vertical
                  gap={8}
                  align="flex-start"
                >
                  <Flex vertical>
                    <Flex>
                      <Typography.Text
                        style={{
                          fontSize: FONT_SIZES.PARA,
                          fontWeight: "bold",
                          color:
                            i.severity == 5
                              ? COLORS.redIdentifier
                              : COLORS.yellowIdentifier,
                        }}
                      >
                        {i.field}
                      </Typography.Text>
                      <Typography.Text
                        style={{ fontSize: FONT_SIZES.PARA, textWrap: "wrap" }}
                      >
                        : {i.issue}
                      </Typography.Text>
                    </Flex>
                    {i.description ? (
                      <Typography.Text
                        style={{
                          fontSize: FONT_SIZES.SUB_TEXT,
                          textWrap: "wrap",
                        }}
                      >
                        {i.description}
                      </Typography.Text>
                    ) : null}
                  </Flex>
                  {i.isReportIssue ? null : i.resolved ? (
                    <Flex vertical style={{  }}>
                      <Typography.Text>Resolved</Typography.Text>
                      <Typography.Text
                        style={{
                          fontSize: FONT_SIZES.SUB_TEXT,
                          color: COLORS.textColorLight,
                        }}
                      >
                        {i.resolutionComments}
                      </Typography.Text>
                    </Flex>
                  ) : (
                    <Tooltip
                      title={
                        RESOLVABLE_ISSUE_FIELDS.includes(i.field)
                          ? undefined
                          : "The flag will be removed automatically once the underlying data issue is fixed"
                      }
                    >
                      <Button
                        size="small"
                        disabled={!RESOLVABLE_ISSUE_FIELDS.includes(i.field)}
                        onClick={() => {
                          setsSelectedIssueToResolve(i);
                        }}
                      >
                        Resolve
                      </Button>
                    </Tooltip>
                  )}
                </Flex>
              );
            })}
          </Flex>
        ) : null}
      </Modal>
      <Modal
        title="Resolve Issue"
        open={!!selectedIssueToResolve}
        onOk={async () => {
          const values = await resolveIssueForm.validateFields();
          await resolveProjectIssue.mutateAsync({
            projectId: projectIssuesSelected!.projectId,
            issueField: selectedIssueToResolve.field,
            resolutionComments: values.resolutionComments,
            resolvedBy: user!.email || "NA",
          });
          setsSelectedIssueToResolve(undefined);
          setProjectIssuesSelected(undefined);
          refetchProjects();
        }}
        okButtonProps={{ loading: resolveProjectIssue.isPending }}
        onCancel={() => {
          setsSelectedIssueToResolve(undefined);
        }}
      >
        <Form
          form={resolveIssueForm}
          layout="vertical"
          style={{ marginTop: 20 }}
          preserve={false}
        >
          <Form.Item name="resolutionComments" label="Comments">
            <Input placeholder="Enter comments" required />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={
          selectedReraProject?.projectName
            ? `RERA Project Details - ${selectedReraProject.projectName}`
            : "RERA Project Details"
        }
        open={!!selectedReraProject}
        onCancel={() => setSelectedReraProject(undefined)}
        footer={null}
        width="90%"
        style={{ maxWidth: "1200px", height: "80vh" }}
        styles={{
          body: {
            height: "calc(80vh - 108px)", // Subtract header and padding
            overflow: "hidden",
            padding: 0,
          },
        }}
      >
        {selectedReraProject?.reraProjectId && isReraDataLoading ? (
          <Flex align="center" justify="center" style={{ height: "100%" }}>
            <Spin />
          </Flex>
        ) : selectedReraData ? (
          <div
            style={{
              height: "100%",
              overflow: "auto",
              padding: "10px",
              backgroundColor: "#f8f9fa",
            }}
          >
            <ReactJson
              src={selectedReraData}
              theme="rjv-default"
              displayDataTypes={true}
              displayObjectSize={true}
              enableClipboard={true}
              collapsed={1}
              sortKeys={true}
              name="reraProject"
              indentWidth={4}
              style={{ fontSize: "14px" }}
            />
          </div>
        ) : (
          <div
            style={{
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Typography.Text type="secondary">
              No RERA project data available.
            </Typography.Text>
          </div>
        )}
      </Modal>

      <Modal
        title={`Status Comments - ${
          selectedProjectForStatusComment?.projectName || ""
        }`}
        open={!!selectedProjectForStatusComment}
        onCancel={() => {
          setSelectedProjectForStatusComment(undefined);
          setEditingCommentIndex(null);
          statusCommentForm.resetFields();
        }}
        footer={null}
        width={700}
      >
        <Flex vertical gap={20} style={{ marginTop: 20 }}>
          <Form
            form={statusCommentForm}
            layout="vertical"
            onFinish={async (values) => {
              const response = await addCommentMutation.mutateAsync({
                projectId: selectedProjectForStatusComment!.projectId,
                commentText: values.comment,
              });

              setSelectedProjectForStatusComment((prev) => ({
                ...prev!,
                statusComment: response.data,
              }));

              updateProjectInCache(
                selectedProjectForStatusComment!.projectId,
                response.data,
              );

              statusCommentForm.resetFields();
            }}
          >
            <Form.Item
              name="comment"
              label="Add New Comment"
              rules={[
                { required: true, message: "Please enter a comment" },
                { min: 3, message: "Comment must be at least 3 characters" },
              ]}
            >
              <Input.TextArea
                rows={3}
                placeholder="Enter status comment..."
                maxLength={500}
                showCount
              />
            </Form.Item>
            <Form.Item>
              <Button
                type="primary"
                htmlType="submit"
                loading={addCommentMutation.isPending}
              >
                Add Comment
              </Button>
            </Form.Item>
          </Form>

          {selectedProjectForStatusComment?.statusComment?.comments?.length >
            0 && (
            <Flex vertical gap={8}>
              <Typography.Text strong>Comment History</Typography.Text>
              <Flex
                vertical
                gap={8}
                style={{
                  maxHeight: "400px",
                  overflowY: "auto",
                  paddingRight: "8px",
                }}
              >
                {[
                  ...(selectedProjectForStatusComment?.statusComment
                    ?.comments || []),
                ]
                  .map((comment, originalIndex) => ({ comment, originalIndex }))
                  .sort((a, b) => {
                    // Sort by resolved status first (unresolved first)
                    if (a.comment.resolved !== b.comment.resolved) {
                      return a.comment.resolved ? 1 : -1;
                    }
                    // Within same resolved status, sort by createdAt descending (newest first)
                    const dateA = a.comment.createdAt
                      ? new Date(a.comment.createdAt).getTime()
                      : 0;
                    const dateB = b.comment.createdAt
                      ? new Date(b.comment.createdAt).getTime()
                      : 0;
                    return dateB - dateA;
                  })
                  .map(({ comment, originalIndex }) => {
                    const actualIndex = originalIndex;
                    const isEditing = editingCommentIndex === actualIndex;

                    return (
                      <Flex
                        key={actualIndex}
                        align="flex-start"
                        gap={12}
                        style={{
                          padding: "12px",
                          border: "1px solid #d9d9d9",
                          borderRadius: "4px",
                          backgroundColor: comment.resolved
                            ? "#f6ffed"
                            : "#fff",
                        }}
                      >
                        <Checkbox
                          checked={comment.resolved}
                          onChange={async (e) => {
                            const response =
                              await toggleResolvedMutation.mutateAsync({
                                projectId:
                                  selectedProjectForStatusComment!.projectId,
                                commentIndex: actualIndex,
                                resolved: e.target.checked,
                              });

                            setSelectedProjectForStatusComment((prev) => ({
                              ...prev!,
                              statusComment: response.data,
                            }));

                            updateProjectInCache(
                              selectedProjectForStatusComment!.projectId,
                              response.data,
                            );
                          }}
                          style={{ marginTop: "4px" }}
                        />

                        <Flex vertical flex={1} gap={4}>
                          {isEditing ? (
                            <Form
                              initialValues={{ editComment: comment.text }}
                              onFinish={async (values) => {
                                const response =
                                  await editCommentMutation.mutateAsync({
                                    projectId:
                                      selectedProjectForStatusComment!
                                        .projectId,
                                    commentIndex: actualIndex,
                                    commentText: values.editComment,
                                  });

                                setSelectedProjectForStatusComment((prev) => ({
                                  ...prev!,
                                  statusComment: response.data,
                                }));

                                updateProjectInCache(
                                  selectedProjectForStatusComment!.projectId,
                                  response.data,
                                );

                                setEditingCommentIndex(null);
                              }}
                            >
                              <Form.Item
                                name="editComment"
                                rules={[
                                  {
                                    required: true,
                                    message: "Comment cannot be empty",
                                  },
                                  {
                                    min: 3,
                                    message:
                                      "Comment must be at least 3 characters",
                                  },
                                ]}
                                style={{ marginBottom: 8 }}
                              >
                                <Input.TextArea
                                  rows={2}
                                  maxLength={500}
                                  showCount
                                  autoFocus
                                />
                              </Form.Item>
                              <Flex gap={8}>
                                <Button
                                  type="primary"
                                  size="small"
                                  htmlType="submit"
                                  loading={editCommentMutation.isPending}
                                >
                                  Save
                                </Button>
                                <Button
                                  size="small"
                                  onClick={() => setEditingCommentIndex(null)}
                                >
                                  Cancel
                                </Button>
                              </Flex>
                            </Form>
                          ) : (
                            <>
                              <Typography.Text
                                style={{
                                  textDecoration: comment.resolved
                                    ? "line-through"
                                    : "none",
                                  color: comment.resolved
                                    ? "#8c8c8c"
                                    : "inherit",
                                }}
                              >
                                {comment.text}
                              </Typography.Text>
                              {comment.createdAt && (
                                <Typography.Text
                                  type="secondary"
                                  style={{ fontSize: "12px" }}
                                >
                                  {new Date(
                                    comment.createdAt,
                                  ).toLocaleDateString("en-IN", {
                                    day: "2-digit",
                                    month: "short",
                                    year: "numeric",
                                  })}
                                </Typography.Text>
                              )}
                            </>
                          )}
                        </Flex>

                        {!isEditing && (
                          <Flex gap={4}>
                            <Tooltip title="Edit">
                              <Button
                                type="text"
                                size="small"
                                icon={<EditOutlined />}
                                onClick={() =>
                                  setEditingCommentIndex(actualIndex)
                                }
                              />
                            </Tooltip>
                            <Tooltip title="Delete">
                              <Button
                                type="text"
                                size="small"
                                danger
                                icon={<DeleteOutlined />}
                                onClick={async () => {
                                  const response =
                                    await deleteCommentMutation.mutateAsync({
                                      projectId:
                                        selectedProjectForStatusComment!
                                          .projectId,
                                      commentIndex: actualIndex,
                                    });

                                  setSelectedProjectForStatusComment(
                                    (prev) => ({
                                      ...prev!,
                                      statusComment: response.data,
                                    }),
                                  );

                                  updateProjectInCache(
                                    selectedProjectForStatusComment!.projectId,
                                    response.data,
                                  );
                                }}
                                loading={deleteCommentMutation.isPending}
                              />
                            </Tooltip>
                          </Flex>
                        )}
                      </Flex>
                    );
                  })}
              </Flex>
            </Flex>
          )}

          {!selectedProjectForStatusComment?.statusComment?.comments
            ?.length && (
            <Typography.Text type="secondary" style={{ textAlign: "center" }}>
              No comments yet. Add your first comment above.
            </Typography.Text>
          )}
        </Flex>
      </Modal>
    </>
  );
};
