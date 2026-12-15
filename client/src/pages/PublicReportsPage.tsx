import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiltersBar, type FiltersValue } from "../components/public/FiltersBar.tsx";
import { ReportCard } from "../components/public/ReportCard.tsx";
import { ReportMap } from "../components/public/ReportMap.tsx";
import { getHealth } from "../services/health.ts";
import { getNeighborhoods } from "../services/neighborhoods.ts";
import { ApiError, listPublicReports, type PublicReport } from "../services/reports.ts";

type Tab = "mapa" | "lista";

type ListState = "loading" | "ok" | "error";

const TAB_CLASS = {
  active: "flex-1 rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white",
  idle:
    "flex-1 rounded-lg border border-neutral-300 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700",
};

export default function PublicReportsPage() {
  const [tab, setTab] = useState<Tab>("mapa");

  const [neighborhoods, setNeighborhoods] = useState<string[]>([]);
  const [neighborhoodsError, setNeighborhoodsError] = useState<string | null>(null);
  const [filters, setFilters] = useState<FiltersValue>({
    neighborhood: "",
    severity: "",
    status: "",
  });

  const [reports, setReports] = useState<PublicReport[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [listState, setListState] = useState<ListState>("loading");
  const [listError, setListError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  // Bumped by the retry button to refetch the same filter combination.
  const [reloadKey, setReloadKey] = useState(0);

  // Footer health indicator (moved from the old placeholder home page).
  const [postgis, setPostgis] = useState<string | null>(null);
  const [apiState, setApiState] = useState<"checking" | "ok" | "error">("checking");

  // Primitive filter values: the filters object is recreated every render, so
  // effects must depend on its contents, not its identity.
  const neighborhood = filters.neighborhood;
  const severity = filters.severity;
  const status = filters.status;

  useEffect(() => {
    getNeighborhoods()
      .then(setNeighborhoods)
      .catch(() => setNeighborhoodsError("Erro ao carregar bairros."));
  }, []);

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL;
    if (apiUrl === undefined) {
      setApiState("error");
      return;
    }
    let cancelled = false;
    getHealth(apiUrl)
      .then((health) => {
        if (!cancelled) {
          setPostgis(health.postgis);
          setApiState("ok");
        }
      })
      .catch(() => {
        if (!cancelled) setApiState("error");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch page 1 of the list whenever the tab opens or a filter changes.
  useEffect(() => {
    if (tab !== "lista") return;
    let cancelled = false;
    setListState("loading");

    listPublicReports({
      neighborhood: neighborhood || undefined,
      severity: severity || undefined,
      status: status || undefined,
      page: 1,
    })
      .then((result) => {
        if (cancelled) return;
        setReports(result.reports);
        setPage(result.page);
        setPages(result.pages);
        setTotal(result.total);
        setListState("ok");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setListError(
          error instanceof ApiError
            ? error.message
            : "Não foi possível carregar os reportes. Verifique sua conexão.",
        );
        setListState("error");
      });

    return () => {
      cancelled = true;
    };
  }, [tab, neighborhood, severity, status, reloadKey]);

  async function loadMore(): Promise<void> {
    if (loadingMore || page >= pages) return;
    setLoadingMore(true);
    try {
      const result = await listPublicReports({
        neighborhood: neighborhood || undefined,
        severity: severity || undefined,
        status: status || undefined,
        page: page + 1,
      });
      setReports((previous) => [...previous, ...result.reports]);
      setPage(result.page);
      setPages(result.pages);
      setTotal(result.total);
    } catch {
      // Keep the already-loaded cards; the button stays for a retry.
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <main className="mx-auto min-h-dvh max-w-5xl px-4 py-5">
      <header className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium tracking-wide text-neutral-500 uppercase">
            Dourados, MS
          </p>
          <h1 className="text-xl font-semibold tracking-tight text-neutral-900">
            <Link to="/">Ruas de Dourados</Link>
          </h1>
        </div>
        <Link
          to="/reportar"
          className="rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white"
        >
          🕳️ Reportar
        </Link>
      </header>

      <p className="mb-4 text-sm text-neutral-600">
        Registro público de buracos e danos nas ruas. Reportes aprovados pela moderação.
      </p>

      <FiltersBar
        neighborhoods={neighborhoods}
        neighborhoodsError={neighborhoodsError}
        value={filters}
        onChange={setFilters}
      />

      <div className="mb-3 flex gap-2" role="tablist" aria-label="Visualização">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "mapa"}
          onClick={() => setTab("mapa")}
          className={tab === "mapa" ? TAB_CLASS.active : TAB_CLASS.idle}
        >
          🗺️ Mapa
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "lista"}
          onClick={() => setTab("lista")}
          className={tab === "lista" ? TAB_CLASS.active : TAB_CLASS.idle}
        >
          📋 Lista
        </button>
      </div>

      {tab === "mapa" ? (
        <ReportMap
          filters={{
            neighborhood: neighborhood || undefined,
            severity: severity || undefined,
            status: status || undefined,
          }}
        />
      ) : (
        <section aria-label="Lista de reportes">
          {listState === "loading" && (
            <p className="rounded-xl border border-neutral-200 bg-white p-6 text-center text-neutral-600" role="status">
              Carregando reportes…
            </p>
          )}

          {listState === "error" && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
              <p className="text-sm text-red-700" role="alert">
                {listError}
              </p>
              <button
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
                className="mt-3 rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white"
              >
                Tentar novamente
              </button>
            </div>
          )}

          {listState === "ok" && (
            <>
              <p className="mb-3 text-sm text-neutral-600">
                {total === 0
                  ? "Nenhum reporte encontrado."
                  : total === 1
                    ? "1 reporte encontrado."
                    : `${total} reportes encontrados.`}
              </p>

              {reports.length === 0 ? (
                <p className="rounded-xl border border-neutral-200 bg-white p-6 text-center text-neutral-600">
                  Nenhum reporte com esses filtros. Ajuste a busca ou{" "}
                  <Link to="/reportar" className="font-medium underline">
                    reporte um problema
                  </Link>
                  .
                </p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {reports.map((report) => (
                    <ReportCard key={report.id} report={report} />
                  ))}
                </ul>
              )}

              {page < pages && (
                <button
                  type="button"
                  onClick={() => void loadMore()}
                  disabled={loadingMore}
                  className="mt-4 w-full rounded-lg border border-neutral-300 bg-white px-4 py-3 text-sm font-semibold text-neutral-700 disabled:opacity-60"
                >
                  {loadingMore ? "Carregando…" : "Carregar mais"}
                </button>
              )}
            </>
          )}
        </section>
      )}

      <footer className="mt-8 border-t border-neutral-200 pt-4 text-xs text-neutral-500">
        <p role="status">
          {apiState === "checking" && "Verificando a API…"}
          {apiState === "ok" && `API disponível · PostGIS ${postgis}`}
          {apiState === "error" && "API indisponível."}
        </p>
        <p className="mt-1">
          <Link to="/admin" className="underline">
            Área de moderação
          </Link>
        </p>
      </footer>
    </main>
  );
}
