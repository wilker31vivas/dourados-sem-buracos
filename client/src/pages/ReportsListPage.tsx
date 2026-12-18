import { Link, useSearchParams } from "react-router-dom";
import {
  EMPTY_FILTERS,
  FiltersBar,
  filtersFromSearchParams,
  hasActiveFilters,
  toFiltersQuery,
  type FiltersValue,
} from "../components/public/FiltersBar.tsx";
import { ReportsListView } from "../components/public/ReportsListView.tsx";
import { useNeighborhoods } from "../hooks/useNeighborhoods.ts";
import { useReportsList } from "../hooks/useReportsList.ts";

// All approved reports with filters + pagination. The URL query string is the
// single source of truth for the filters: links from the home carry them over
// (?neighborhood=...&severity=...&status=...), and changing a select rewrites
// the URL so the view can be shared or reloaded as-is.
export default function ReportsListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = filtersFromSearchParams(searchParams);

  const {
    neighborhoods,
    status: neighborhoodsStatus,
    error: neighborhoodsError,
    reload: reloadNeighborhoods,
  } = useNeighborhoods();

  const list = useReportsList({ filters });

  function handleFiltersChange(next: FiltersValue): void {
    const query = toFiltersQuery(next);
    setSearchParams(new URLSearchParams(query), { replace: true });
  }

  return (
    <main className="mx-auto w-full max-w-page flex-1 px-4 py-6 sm:px-6">
      <Link
        to="/"
        className="inline-flex min-h-11 items-center gap-1.5 rounded-control font-display text-sm font-semibold text-primary underline-offset-4 hover:underline"
      >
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
          <path d="M19 12H5M11 6l-6 6 6 6" />
        </svg>
        Voltar ao início
      </Link>

      <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Todos os relatos
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-muted sm:text-base">
        Reportes aprovados pela moderação. Filtre por bairro, gravidade ou situação.
      </p>

      <div className="mt-5">
        <FiltersBar
          neighborhoods={neighborhoods}
          neighborhoodsStatus={neighborhoodsStatus}
          neighborhoodsError={neighborhoodsError}
          onRetryNeighborhoods={reloadNeighborhoods}
          value={filters}
          onChange={handleFiltersChange}
        />
      </div>

      <div className="mt-4 sm:mt-5">
        <ReportsListView
          list={list}
          hasFilters={hasActiveFilters(filters)}
          onClearFilters={() => handleFiltersChange(EMPTY_FILTERS)}
        />
      </div>
    </main>
  );
}
