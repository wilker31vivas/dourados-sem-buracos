import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  EMPTY_FILTERS,
  FiltersBar,
  hasActiveFilters,
  toFiltersQuery,
  type FiltersValue,
} from "../components/public/FiltersBar.tsx";
import { Hero } from "../components/public/Hero.tsx";
import { LatestReports } from "../components/public/LatestReports.tsx";
import { LazyReportMap } from "../components/public/LazyReportMap.tsx";
import { StatsCards } from "../components/public/StatsCards.tsx";
import { useNeighborhoods } from "../hooks/useNeighborhoods.ts";

export default function PublicReportsPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<FiltersValue>(EMPTY_FILTERS);

  const {
    neighborhoods,
    status: neighborhoodsStatus,
    error: neighborhoodsError,
    reload: reloadNeighborhoods,
  } = useNeighborhoods();

  const listHref = `/lista${toFiltersQuery(filters)}`;

  return (
    <main className="flex-1">
      <Hero />

      <div className="mx-auto w-full max-w-page px-4 py-6 sm:px-6">
        {/* Two clear actions: report (primary, dark text on orange) and jump
            straight to the map preview. Both keep a 48px touch height. */}
        <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-[1.2fr_1fr] sm:flex sm:items-center">
          <Link
            to="/reportar"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-control bg-primary px-4 py-3 text-center font-display text-sm leading-tight font-semibold text-on-primary shadow-glow-primary transition-colors hover:bg-primary-hover sm:px-6 sm:text-base"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-5 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v8M8 12h8" />
            </svg>
            Reportar um problema
          </Link>
          <a
            href="#mapa"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-control border border-border-control bg-surface/60 px-4 py-3 font-display text-sm font-semibold text-foreground transition-colors hover:bg-surface-raised sm:px-6 sm:text-base"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-5 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11Z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
            Ver no mapa
          </a>
        </div>

        <StatsCards />

        <div className="mt-6 scroll-mt-20" id="mapa">
          <FiltersBar
            neighborhoods={neighborhoods}
            neighborhoodsStatus={neighborhoodsStatus}
            neighborhoodsError={neighborhoodsError}
            onRetryNeighborhoods={reloadNeighborhoods}
            value={filters}
            onChange={setFilters}
          />

          {/* Mobile: map then latest reports, stacked. Desktop: map ~60% on
              the left, latest reports ~40% on the right. */}
          <div className="mt-4 grid grid-cols-1 gap-5 sm:mt-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
            <section aria-labelledby="map-heading" className="min-w-0">
              <h2 id="map-heading" className="sr-only">
                Mapa dos reportes
              </h2>
              <LazyReportMap
                filters={{
                  neighborhood: filters.neighborhood || undefined,
                  severity: filters.severity || undefined,
                  status: filters.status || undefined,
                }}
                onShowList={() => navigate(listHref)}
              />
            </section>

            <LatestReports
              filters={filters}
              hasFilters={hasActiveFilters(filters)}
              onClearFilters={() => setFilters(EMPTY_FILTERS)}
              seeAllHref={listHref}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
