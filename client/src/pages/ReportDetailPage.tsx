import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { SeverityBadge, StatusBadge } from "../components/public/Badges.tsx";
import { LazyReportMap } from "../components/public/LazyReportMap.tsx";
import { SuggestionForm } from "../components/public/SuggestionForm.tsx";
import { ApiError, getPublicReport, type PublicReport } from "../services/reports.ts";

type DetailState =
  | { kind: "loading" }
  | { kind: "error"; message: string; notFound: boolean }
  | { kind: "ok"; report: PublicReport };

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export default function ReportDetailPage() {
  const { id = "" } = useParams();
  const [state, setState] = useState<DetailState>({ kind: "loading" });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ kind: "loading" });

    getPublicReport(id)
      .then((report) => {
        if (!cancelled) setState({ kind: "ok", report });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const notFound = error instanceof ApiError && error.code === "REPORT_NOT_FOUND";
        setState({
          kind: "error",
          message:
            error instanceof ApiError
              ? error.message
              : "Não foi possível carregar o reporte. Verifique sua conexão.",
          notFound,
        });
      });

    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  if (state.kind === "loading") {
    return (
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-10 sm:px-6">
        <p className="font-display text-muted" role="status">
          Carregando reporte…
        </p>
      </main>
    );
  }

  if (state.kind === "error") {
    return (
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-10 sm:px-6">
        <div className="rounded-card border border-border bg-surface p-6 shadow-card">
          <p
            className={`font-display text-lg font-semibold ${
              state.notFound ? "text-foreground" : "text-danger"
            }`}
            role="alert"
          >
            {state.notFound ? "Reporte não encontrado." : state.message}
          </p>
          {state.notFound && (
            <p className="mt-2 text-sm text-muted">
              Ele pode ter sido removido ou ainda está em moderação.
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/"
              className="inline-flex min-h-11 items-center justify-center rounded-control bg-primary px-4 py-2.5 font-display text-sm font-semibold text-on-primary shadow-glow-primary transition-colors hover:bg-primary-hover"
            >
              Voltar ao mapa
            </Link>
            {!state.notFound && (
              <button
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
                className="inline-flex min-h-11 items-center justify-center rounded-control border border-border-control bg-surface px-4 py-2.5 font-display text-sm font-semibold text-foreground transition-colors hover:bg-surface-raised"
              >
                Tentar novamente
              </button>
            )}
          </div>
        </div>
      </main>
    );
  }

  const { report } = state;

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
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
        <Link
          to="/reportar"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-control bg-primary px-4 py-2.5 font-display text-sm font-semibold text-on-primary shadow-glow-primary transition-colors hover:bg-primary-hover"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v8M8 12h8" strokeLinecap="round" />
          </svg>
          Reportar
        </Link>
      </div>

      <article className="rounded-card border border-border bg-surface p-4 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <SeverityBadge severity={report.severity} />
          <StatusBadge status={report.status} />
        </div>

        <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {report.address_text}
        </h1>
        <p className="mt-1 text-sm text-muted">{report.neighborhood}</p>

        {/* The day counter is the headline metric of the whole app: open ones
            wear the loud inverted block, resolved ones recede. */}
        {report.days_open !== null && (
          <p
            className={`mt-4 inline-flex items-center gap-1.5 rounded-control px-4 py-3 font-display text-base font-semibold ${
              report.status === "open"
                ? "bg-inverse text-on-inverse"
                : "border border-border bg-canvas text-muted"
            }`}
            role="status"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="size-4 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <circle cx="8" cy="8" r="6" />
              <path d="M8 4.5V8l2.5 1.5" strokeLinecap="round" />
            </svg>
            <span>{report.status === "resolved" ? "Ficou aberto por" : "Reportado há"}</span>
            <span
              className={`text-xl font-bold tabular-nums ${
                report.status === "open" ? "" : "text-success-fg"
              }`}
            >
              {report.days_open}
            </span>
            <span>{report.days_open === 1 ? "dia" : "dias"}</span>
          </p>
        )}

        {report.photos.length > 0 && (
          <div className="mt-5">
            <h2 className="font-display text-sm font-semibold text-foreground">Fotos</h2>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {report.photos.map((photo, index) => (
                <a key={photo.url} href={photo.url} target="_blank" rel="noreferrer">
                  <img
                    src={photo.url}
                    alt={`Foto ${index + 1} do reporte em ${report.address_text}`}
                    loading="lazy"
                    className="aspect-square w-full rounded-control bg-skeleton object-cover"
                  />
                </a>
              ))}
            </div>
          </div>
        )}

        {report.description && (
          <p className="mt-5 text-sm leading-relaxed text-foreground sm:text-base">
            {report.description}
          </p>
        )}

        {report.reporter_name && (
          <p className="mt-3 text-xs text-muted">Reportado por {report.reporter_name}</p>
        )}

        <dl className="mt-5 flex flex-col gap-2 rounded-control border border-border bg-canvas p-3.5 text-sm sm:p-4">
          <div className="flex justify-between gap-3">
            <dt className="text-muted">Reportado em</dt>
            <dd className="text-right font-medium text-foreground">{formatDate(report.created_at)}</dd>
          </div>
          {report.resolved_at && (
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Solucionado em</dt>
              <dd className="text-right font-medium text-foreground">{formatDate(report.resolved_at)}</dd>
            </div>
          )}
        </dl>
      </article>

      {/* Only open reports take suggestions: a resolved one is already closed. */}
      {report.status === "open" && <SuggestionForm reportId={report.id} />}

      <section className="mt-5">
        <h2 className="font-display text-lg font-semibold text-foreground">Localização</h2>
        <div className="mt-2">
          <LazyReportMap
            filters={{}}
            focus={{
              lat: report.lat,
              lng: report.lng,
              severity: report.severity,
              status: report.status,
            }}
            fallbackClassName="h-44"
          />
        </div>
      </section>
    </main>
  );
}
