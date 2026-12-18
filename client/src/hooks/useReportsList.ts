import { useCallback, useEffect, useState } from "react";
import { listPublicReports, type PublicReport, type Severity } from "../services/reports.ts";
import type { PublicReportStatus } from "../services/reports.ts";
import { toErrorMessage } from "../services/api.ts";

export type ReportsListStatus = "loading" | "ok" | "error";

// Same shape as the UI filter state, where an empty string means "all".
// Kept structural (not imported from FiltersBar) so the hook never depends
// on a component.
type ReportsListFilters = {
  neighborhood?: string;
  severity?: Severity | "";
  status?: PublicReportStatus | "";
};

type UseReportsListOptions = {
  filters: ReportsListFilters;
  // The list only fetches while its section is visible.
  enabled?: boolean;
  // Page size (e.g. 3 for the "Últimos relatos" preview on the home screen).
  limit?: number;
};

export type ReportsListResult = {
  reports: PublicReport[];
  total: number;
  page: number;
  pages: number;
  status: ReportsListStatus;
  error: string | null;
  loadingMore: boolean;
  loadMoreError: string | null;
  reload: () => void;
  loadMore: () => void;
};

const LIST_ERROR = "Não foi possível carregar os reportes. Verifique sua conexão.";
const LOAD_MORE_ERROR = "Não foi possível carregar mais reportes. Tente novamente.";

// Owns everything about the paginated public list: fetching, pagination,
// retries and cancellation. The page only reads the result and renders it.
export function useReportsList({
  filters,
  enabled = true,
  limit,
}: UseReportsListOptions): ReportsListResult {
  const [reports, setReports] = useState<PublicReport[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState<ReportsListStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Primitive deps on purpose: the filters object is recreated on every parent
  // render, and depending on its identity would refetch in a loop.
  const neighborhood = filters.neighborhood ?? "";
  const severity = filters.severity ?? "";
  const statusFilter = filters.status ?? "";

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    setStatus("loading");
    setError(null);
    setLoadMoreError(null);

    listPublicReports(
      {
        neighborhood: neighborhood || undefined,
        severity: severity || undefined,
        status: statusFilter || undefined,
        page: 1,
        limit,
      },
      controller.signal,
    )
      .then((result) => {
        setReports(result.reports);
        setPage(result.page);
        setPages(result.pages);
        setTotal(result.total);
        setStatus("ok");
      })
      .catch((caught: unknown) => {
        // An aborted request is our own cleanup, not a failure to report.
        if (controller.signal.aborted) return;
        setError(toErrorMessage(caught, LIST_ERROR));
        setStatus("error");
      });

    return () => controller.abort();
  }, [enabled, neighborhood, severity, statusFilter, limit, reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  const loadMore = useCallback(() => {
    if (loadingMore || status !== "ok" || page >= pages) return;
    setLoadingMore(true);
    setLoadMoreError(null);

    listPublicReports({
      neighborhood: neighborhood || undefined,
      severity: severity || undefined,
      status: statusFilter || undefined,
      page: page + 1,
      limit,
    })
      .then((result) => {
        setReports((previous) => [...previous, ...result.reports]);
        setPage(result.page);
        setPages(result.pages);
        setTotal(result.total);
      })
      .catch((caught: unknown) => {
        // Keep the cards already on screen; only the button reports the failure.
        setLoadMoreError(toErrorMessage(caught, LOAD_MORE_ERROR));
      })
      .finally(() => setLoadingMore(false));
  }, [loadingMore, status, page, pages, neighborhood, severity, statusFilter, limit]);

  return {
    reports,
    total,
    page,
    pages,
    status,
    error,
    loadingMore,
    loadMoreError,
    reload,
    loadMore,
  };
}
