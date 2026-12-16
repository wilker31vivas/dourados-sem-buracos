import { useEffect, useState } from "react";
import { getHealth } from "../services/health.ts";

export type ApiHealthStatus = "checking" | "ok" | "error";

type ApiHealthResult = {
  status: ApiHealthStatus;
  postgis: string | null;
};

// Footer diagnostic, hidden behind a disclosure. The request only fires once
// the user actually opens it, so a slow health check never competes with the
// content people came for on a slow connection.
export function useApiHealth(enabled: boolean): ApiHealthResult {
  const [status, setStatus] = useState<ApiHealthStatus>("checking");
  const [postgis, setPostgis] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    getHealth(controller.signal)
      .then((health) => {
        if (controller.signal.aborted) return;
        setPostgis(health.postgis);
        setStatus("ok");
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("error");
      });
    return () => controller.abort();
  }, [enabled]);

  return { status, postgis };
}
