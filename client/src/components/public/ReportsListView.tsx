import { Link } from "react-router-dom";
import { EmptyState } from "../feedback/EmptyState.tsx";
import { ErrorState } from "../feedback/ErrorState.tsx";
import type { ReportsListResult } from "../../hooks/useReportsList.ts";
import { ReportCard } from "./ReportCard.tsx";
import { ReportListSkeleton } from "./ReportListSkeleton.tsx";

type ReportsListViewProps = {
  list: ReportsListResult;
  hasFilters: boolean;
  onClearFilters: () => void;
};

// Every state of the paginated list: loading skeleton, error with retry,
// empty (with one next step) and the loaded cards with "load more".
// The page only decides *when* to render this, never *how* it looks.
export function ReportsListView({ list, hasFilters, onClearFilters }: ReportsListViewProps) {
  const {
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
  } = list;

  return (
    <section aria-label="Lista de reportes" aria-busy={status === "loading"}>
      {status === "loading" && <ReportListSkeleton />}

      {status === "error" && error && <ErrorState message={error} onRetry={reload} />}

      {status === "ok" && (
        <>
          {total > 0 && (
            <p className="mb-3 text-sm text-muted" role="status">
              {total === 1 ? "1 reporte encontrado." : `${total} reportes encontrados.`}
            </p>
          )}

          {reports.length === 0 ? (
            hasFilters ? (
              <EmptyState
                title="Nenhum reporte com esses filtros"
                description="Tente outro bairro, gravidade ou situação."
                action={
                  <button
                    type="button"
                    onClick={onClearFilters}
                    className="inline-flex min-h-11 items-center justify-center rounded-control border border-border-control bg-surface px-5 py-2.5 font-display text-sm font-semibold text-foreground transition-colors hover:bg-surface-raised"
                  >
                    Limpar filtros
                  </button>
                }
              />
            ) : (
              <EmptyState
                title="Ainda não há reportes por aqui"
                description="Seja o primeiro a registrar um problema na sua rua."
                action={
                  <Link
                    to="/reportar"
                    className="inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-5 py-2.5 font-display text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover"
                  >
                    Reportar um problema
                  </Link>
                }
              />
            )
          ) : (
            <ul className="flex flex-col gap-3">
              {reports.map((report) => (
                <ReportCard key={report.id} report={report} />
              ))}
            </ul>
          )}

          {loadMoreError && (
            <p
              className="mt-3 rounded-control border border-danger/40 bg-danger-bg px-3 py-2 font-display text-sm font-semibold text-danger"
              role="alert"
            >
              {loadMoreError}
            </p>
          )}

          {page < pages && (
            <button
              type="button"
              onClick={loadMore}
              disabled={loadingMore}
              className="mt-4 min-h-11 w-full rounded-control border border-border-control bg-surface px-4 py-3 font-display text-sm font-semibold text-foreground transition-colors hover:bg-surface-raised disabled:opacity-60"
            >
              {loadingMore ? "Carregando…" : "Carregar mais"}
            </button>
          )}
        </>
      )}
    </section>
  );
}
