import { useState } from "react";
import { Link } from "react-router-dom";
import { ThemeToggle } from "../components/ThemeToggle.tsx";
import { FiltersBar, type FiltersValue } from "../components/public/FiltersBar.tsx";
import { LazyReportMap } from "../components/public/LazyReportMap.tsx";
import { OpenReportsCount } from "../components/public/OpenReportsCount.tsx";
import { ReportsListView } from "../components/public/ReportsListView.tsx";
import { ViewTabs, type ViewTab } from "../components/public/ViewTabs.tsx";
import { useApiHealth } from "../hooks/useApiHealth.ts";
import { useNeighborhoods } from "../hooks/useNeighborhoods.ts";
import { useOpenReportsCount } from "../hooks/useOpenReportsCount.ts";
import { useReportsList } from "../hooks/useReportsList.ts";

export default function PublicReportsPage() {
  const [tab, setTab] = useState<ViewTab>("mapa");
  const [filters, setFilters] = useState<FiltersValue>({
    neighborhood: "",
    severity: "",
    status: "",
  });
  // The health check only runs once the disclosure is opened.
  const [showApiStatus, setShowApiStatus] = useState(false);

  const {
    neighborhoods,
    status: neighborhoodsStatus,
    error: neighborhoodsError,
    reload: reloadNeighborhoods,
  } = useNeighborhoods();
  const { count, status: countStatus } = useOpenReportsCount();
  const { status: apiState, postgis } = useApiHealth(showApiStatus);

  const list = useReportsList({
    filters,
    enabled: tab === "lista",
  });

  const hasFilters =
    filters.neighborhood !== "" || filters.severity !== "" || filters.status !== "";

  function clearFilters(): void {
    setFilters({ neighborhood: "", severity: "", status: "" });
  }

  return (
    <main className="mx-auto min-h-dvh max-w-5xl px-4 py-5">
      <header className="mb-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-widest text-ink-muted uppercase">
              Dourados, MS
            </p>
            <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              <Link to="/">Dourados Sem Buracos</Link>
            </h1>
          </div>
          <ThemeToggle />
        </div>

        <p className="mt-3 max-w-2xl text-sm text-ink-muted sm:text-base">
          Registro público de buracos e danos nas ruas. Todo reporte é verificado pela moderação
          antes de aparecer no mapa.
        </p>

        {/* One primary action on the screen, plus the metric that justifies it. */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            to="/reportar"
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand px-6 py-3 font-display text-base font-semibold text-on-brand shadow-sm transition-colors hover:bg-brand-strong sm:w-auto"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v8M8 12h8" strokeLinecap="round" />
            </svg>
            Reportar um problema
          </Link>
          <OpenReportsCount count={count} status={countStatus} />
        </div>
      </header>

      <FiltersBar
        neighborhoods={neighborhoods}
        neighborhoodsStatus={neighborhoodsStatus}
        neighborhoodsError={neighborhoodsError}
        onRetryNeighborhoods={reloadNeighborhoods}
        value={filters}
        onChange={setFilters}
      />

      <ViewTabs value={tab} onChange={setTab} />

      {/* Both panels stay mounted (hidden, not unmounted) so switching back
          does not reload the basemap or lose the loaded list. */}
      <div
        role="tabpanel"
        id="painel-mapa"
        aria-labelledby="tab-mapa"
        className={tab === "mapa" ? undefined : "hidden"}
      >
        <LazyReportMap
          filters={{
            neighborhood: filters.neighborhood || undefined,
            severity: filters.severity || undefined,
            status: filters.status || undefined,
          }}
          onShowList={() => setTab("lista")}
        />
      </div>

      <div
        role="tabpanel"
        id="painel-lista"
        aria-labelledby="tab-lista"
        className={tab === "lista" ? undefined : "hidden"}
      >
        <ReportsListView list={list} hasFilters={hasFilters} onClearFilters={clearFilters} />
      </div>

      <footer className="mt-8 border-t border-hairline pt-2 text-xs text-ink-muted">
        <p>Feito por moradores de Dourados · Dados verificados pela moderação.</p>

        <div className="flex flex-wrap items-center gap-x-6">
          <Link to="/admin" className="inline-flex min-h-11 items-center underline">
            Área de moderação
          </Link>

          {/* Technical detail on demand: it never interrupts the public read,
              but stays one click away when something needs diagnosing. */}
          <details onToggle={(event) => setShowApiStatus(event.currentTarget.open)}>
            <summary className="cursor-pointer py-3.5 underline">Status da API</summary>
            <p role="status" className="pb-2">
              {apiState === "checking" && "Verificando a API…"}
              {apiState === "ok" && `API disponível · PostGIS ${postgis}`}
              {apiState === "error" && "API indisponível."}
            </p>
          </details>
        </div>
      </footer>
    </main>
  );
}
