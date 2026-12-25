import { useState } from "react";
import {
  generateScoresStreamed,
  ScoreCardBatchResult,
  ScoreCardProgress,
} from "../libs/api/projects";
import { queryKeys } from "../libs/constants";
import { queryClient } from "../libs/query-client";

export interface ReportRun {
  running: boolean;
  // Project id -> name
  projectNames: Record<string, string>;
  progress?: ScoreCardProgress;
  result?: ScoreCardBatchResult;
  error?: string;
}

// One streamed report generation at a time, over several projects -
// ReportRunAlert shows how it's going
export function useReportGeneration() {
  const [reportRun, setReportRun] = useState<ReportRun>();

  // Empty `pillars` generates only the parts a project hasn't been scored on
  // yet. Resolves to whether the request went through - single projects can
  // still have failed, see reportRun.result.
  const generateReports = async (
    projectNames: Record<string, string>,
    pillars: string[],
  ) => {
    setReportRun({ running: true, projectNames });
    try {
      const result = await generateScoresStreamed(
        Object.keys(projectNames),
        (progress) => setReportRun((run) => run && { ...run, progress }),
        pillars.length ? pillars : undefined,
      );
      setReportRun((run) => run && { ...run, running: false, result });
      return true;
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      setReportRun((run) => run && { ...run, running: false, error });
      return false;
    } finally {
      queryClient.invalidateQueries({ queryKey: [queryKeys.projects] });
      queryClient.invalidateQueries({ queryKey: [queryKeys.lvnzyProjects] });
    }
  };

  return {
    reportRun,
    generateReports,
    dismissReportRun: () => setReportRun(undefined),
  };
}
