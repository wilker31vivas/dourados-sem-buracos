import { useCallback, useEffect, useState } from "react";
import { toErrorMessage } from "../services/api.ts";
import { getPublicStats, type PublicStats } from "../services/stats.ts";

export type PublicStatsStatus = "loading" | "ok" | "error";

type PublicStatsResult = {
  stats: PublicStats | null;
  status: PublicStatsStatus;
  error: string | null;
  reload: () => void;
};

const STATS_ERROR = "Não foi possível carregar as estatísticas. Verifique sua conexão.";

// City-wide aggregates for the home stat cards. Same shape as the other data
// hooks: loading, ok, error with a pt-BR message and a retry that refetches.
export function usePublicStats(): PublicStatsResult {
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [status, setStatus] = useState<PublicStatsStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    setError(null);

    getPublicStats(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setStats(result);
        setStatus("ok");
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return;
        setError(toErrorMessage(caught, STATS_ERROR));
        setStatus("error");
      });

    return () => controller.abort();
  }, [reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  return { stats, status, error, reload };
}
