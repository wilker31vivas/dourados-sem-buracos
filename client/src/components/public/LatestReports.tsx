import { Link } from "react-router-dom";
import { useReportsList } from "../../hooks/useReportsList.ts";
import { EmptyState } from "../feedback/EmptyState.tsx";
import { ErrorState } from "../feedback/ErrorState.tsx";
import type { FiltersValue } from "./FiltersBar.tsx";
import { ReportCard } from "./ReportCard.tsx";
import { ReportListSkeleton } from "./ReportListSkeleton.tsx";

const PREVIEW_LIMIT = 3;

function ClockIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-5 shrink-0 text-primary sm:size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

// Home preview: the 3 most recent approved reports. It respects the same
// filters as the map, and "Ver todos" takes them to /lista so the full list
// opens with the same view.
export function LatestReports({
  filters,
  hasFilters,
  onClearFilters,
  seeAllHref,
}: {
  filters: FiltersValue;
  hasFilters: boolean;
  onClearFilters: () => void;
  seeAllHref: string;
}) {
  const { reports, status, error, reload } = useReportsList({
    filters,
    limit: PREVIEW_LIMIT,
  });

  return (
    <section
      aria-labelledby="latest-heading"
      aria-busy={status === "loading"}
      className="min-w-0"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2
          id="latest-heading"
          className="flex items-center gap-2 font-display text-heading text-foreground"
        >
          <ClockIcon />
          Últimos relatos
        </h2>
        <Link
          to={seeAllHref}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-control px-1 font-display text-sm font-semibold text-primary underline-offset-4 hover:underline"
        >
          Ver todos
          <ArrowRightIcon />
        </Link>
      </div>

      {status === "loading" && <ReportListSkeleton count={PREVIEW_LIMIT} />}

      {status === "error" && error && <ErrorState message={error} onRetry={reload} />}

      {status === "ok" &&
        (reports.length === 0 ? (
          hasFilters ? (
            <EmptyState
              title="Nenhum relato com esses filtros"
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
              title="Ainda não há relatos"
              description="Os problemas aprovados pela moderação aparecem aqui."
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
              <ReportCard key={report.id} report={report} headingLevel="h3" />
            ))}
          </ul>
        ))}
    </section>
  );
}
