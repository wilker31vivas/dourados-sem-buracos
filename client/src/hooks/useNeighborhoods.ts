import { useCallback, useEffect, useState } from "react";
import { getNeighborhoods } from "../services/neighborhoods.ts";
import { toErrorMessage } from "../services/api.ts";

export type NeighborhoodsStatus = "loading" | "ok" | "error";

type NeighborhoodsResult = {
  neighborhoods: string[];
  status: NeighborhoodsStatus;
  error: string | null;
  reload: () => void;
};

// Neighborhoods are static for the life of the page, so they are fetched once
// on mount. `reload` exists because a failed filter select must not be a dead
// end: the user needs a way to try again.
export function useNeighborhoods(): NeighborhoodsResult {
  const [neighborhoods, setNeighborhoods] = useState<string[]>([]);
  const [status, setStatus] = useState<NeighborhoodsStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    setError(null);

    getNeighborhoods(controller.signal)
      .then((names) => {
        if (controller.signal.aborted) return;
        setNeighborhoods(names);
        setStatus("ok");
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return;
        setError(toErrorMessage(caught, "Não foi possível carregar os bairros."));
        setStatus("error");
      });

    return () => controller.abort();
  }, [reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  return { neighborhoods, status, error, reload };
}
