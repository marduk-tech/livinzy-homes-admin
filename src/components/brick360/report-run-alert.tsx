import { Alert, Flex, Spin, Typography } from "antd";
import { ReportRun } from "../../hooks/use-report-generation";
import { ScoreCardProgress } from "../../libs/api/projects";

// One line describing where a streamed report request has got to
const describeProgress = ({
  stage,
  total,
  passed,
  failed,
  attempt,
}: ScoreCardProgress) => {
  if (stage === "data-processing") {
    return `Processing data: ${passed + failed}/${total} done - ${passed} passed, ${failed} failed`;
  }
  if (stage === "report-processing") {
    const toScore = total - failed;
    return `Generating reports${attempt && attempt > 1 ? ` (retry ${attempt - 1})` : ""}: ${passed}/${toScore} done${failed ? ` - ${failed} failed in data processing` : ""}`;
  }
  return `Reports processed: ${passed} passed, ${failed} failed`;
};

export const ReportRunAlert: React.FC<{
  reportRun: ReportRun;
  onClose: () => void;
}> = ({ reportRun, onClose }) => {
  const { running, projectNames, progress, result, error } = reportRun;
  const failedResults = (result?.results || []).filter((r) => !r.success);

  const getType = () => {
    if (running) return "info";
    if (!error && result?.success) return "success";
    return failedResults.length < (result?.results.length ?? 0)
      ? "warning"
      : "error";
  };

  const getMessage = () => {
    if (error) return `Report request failed: ${error}`;
    if (progress) return describeProgress(progress);
    return `Starting report generation for ${Object.keys(projectNames).length} project(s)...`;
  };

  return (
    <Alert
      style={{ marginBottom: 12 }}
      showIcon
      icon={running ? <Spin size="small" /> : undefined}
      closable={!running}
      onClose={onClose}
      type={getType()}
      message={getMessage()}
      description={
        failedResults.length ? (
          <Flex vertical gap={2}>
            {failedResults.map((r) => (
              <Typography.Text key={r.projectId} type="danger">
                {projectNames[r.projectId] || r.projectId}: {r.error}
              </Typography.Text>
            ))}
          </Flex>
        ) : undefined
      }
    />
  );
};
