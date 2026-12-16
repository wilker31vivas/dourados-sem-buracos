import { useEffect, useState } from "react";
import {
  listPublicReports,
  type PublicReport,
  type PublicReportFilters,
} from "../services/reports.ts";
import { toErrorMessage } from "../services/api.ts";

export type MapReportsStatus = "loading" | "ok" | "error";

type UseReportsByBoundsOptions = {
  filters: PublicReportFilters;
  // null until the map reports its first viewport.
  bbox: string | null;
};

type MapReportsResult = {
  reports: PublicReport[];
  status: MapReportsStatus;
  error: string | null;
  reload: () => void;
};

const MAP_ERROR = "Não foi possível carregar os reportes neste mapa.";

// Fetches the reports inside the current viewport. Previous markers stay on
// screen while a new viewport loads, so panning never blanks the map.
export function useReportsByBounds({
  filters,
  bbox,
}: UseReportsByBoundsOptions): MapReportsResult {
  const [reports, setReports] = useState<PublicReport[]>([]);
  const [status, setStatus] = useState<MapReportsStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Primitive deps on purpose: the filters object is recreated on every parent
  // render, and depending on its identity would refetch in a loop.
  const neighborhood = filters.neighborhood ?? "";
  const severity = filters.severity ?? "";
  const statusFilter = filters.status ?? "";

  useEffect(() => {
    if (!bbox) return;
    const controller = new AbortController();
    setStatus("loading");
    setError(null);

    listPublicReports(
      {
        neighborhood: neighborhood || undefined,
        severity: severity || undefined,
        status: statusFilter || undefined,
        bbox,
        limit: 100,
      },
      controller.signal,
    )
      .then((result) => {
        if (controller.signal.aborted) return;
        setReports(result.reports);
        setStatus("ok");
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return;
        setError(toErrorMessage(caught, MAP_ERROR));
        setStatus("error");
      });

    return () => controller.abort();
  }, [neighborhood, severity, statusFilter, bbox, reloadKey]);

  const reload = () => setReloadKey((key) => key + 1);

  return { reports, status, error, reload };
}
