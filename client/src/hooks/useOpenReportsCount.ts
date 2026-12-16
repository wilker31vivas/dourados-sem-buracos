import { useEffect, useState } from "react";
import { listPublicReports } from "../services/reports.ts";

export type OpenCountStatus = "loading" | "ok" | "error";

type OpenCountResult = {
  count: number | null;
  status: OpenCountStatus;
};

// City-wide number of approved and still-open reports: the headline metric of
// the home screen. limit=1 keeps the payload to a few bytes — only `total` is
// read, the report itself is discarded.
export function useOpenReportsCount(): OpenCountResult {
  const [count, setCount] = useState<number | null>(null);
  const [status, setStatus] = useState<OpenCountStatus>("loading");

  useEffect(() => {
    const controller = new AbortController();
    listPublicReports({ status: "open", limit: 1 }, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setCount(result.total);
        setStatus("ok");
      })
      .catch(() => {
        // A missing counter must not block the page: the component hides it.
        if (!controller.signal.aborted) setStatus("error");
      });
    return () => controller.abort();
  }, []);

  return { count, status };
}
