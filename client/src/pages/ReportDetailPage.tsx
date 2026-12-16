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
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-5 py-10">
        <p className="font-display text-ink-muted" role="status">
          Carregando reporte…
        </p>
      </main>
    );
  }

  if (state.kind === "error") {
    return (
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-5 py-10">
        <p className="font-display text-lg font-semibold text-danger" role="alert">
          {state.notFound ? "Reporte não encontrado." : state.message}
        </p>
        {state.notFound && (
          <p className="mt-2 text-sm text-ink-muted">
            Ele pode ter sido removido ou ainda está em moderação.
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand px-4 py-2.5 font-display text-sm font-semibold text-on-brand transition-colors hover:bg-brand-strong"
          >
            Voltar ao mapa
          </Link>
          {!state.notFound && (
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-control bg-surface px-4 py-2.5 font-display text-sm font-semibold text-ink transition-colors hover:bg-paper"
            >
              Tentar novamente
            </button>
          )}
        </div>
      </main>
    );
  }

  const { report } = state;

  return (
    <main className="mx-auto min-h-dvh max-w-2xl px-4 py-5">
      <header className="mb-4 flex items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center font-display text-sm font-semibold text-ink-muted underline"
        >
          ← Voltar
        </Link>
        <Link
          to="/reportar"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-brand px-4 py-2.5 font-display text-sm font-semibold text-on-brand transition-colors hover:bg-brand-strong"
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
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <SeverityBadge severity={report.severity} />
        <StatusBadge status={report.status} />
      </div>

      <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink">
        {report.address_text}
      </h1>
      <p className="mt-1 text-sm text-ink-muted">{report.neighborhood}</p>

      {/* The day counter is the headline metric of the whole app: open ones
          wear the loud inverted block, resolved ones recede. */}
      {report.days_open !== null && (
        <p
          className={`mt-3 inline-flex items-center gap-1.5 rounded-md px-4 py-3 font-display text-base font-semibold ${
            report.status === "open"
              ? "bg-strong text-on-strong"
              : "border border-hairline bg-paper text-ink-muted"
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
              report.status === "open" ? "" : "text-solved"
            }`}
          >
            {report.days_open}
          </span>
          <span>{report.days_open === 1 ? "dia" : "dias"}</span>
        </p>
      )}

      {report.photos.length > 0 && (
        <div className="mt-4">
          <h2 className="font-display text-sm font-semibold text-ink">Fotos</h2>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {report.photos.map((photo, index) => (
              <a key={photo.url} href={photo.url} target="_blank" rel="noreferrer">
                <img
                  src={photo.url}
                  alt={`Foto ${index + 1} do reporte em ${report.address_text}`}
                  loading="lazy"
                  className="aspect-square w-full rounded-lg bg-skeleton object-cover"
                />
              </a>
            ))}
          </div>
        </div>
      )}

      {report.description && (
        <p className="mt-4 text-sm leading-relaxed text-ink">{report.description}</p>
      )}

      {report.reporter_name && (
        <p className="mt-3 text-xs text-ink-muted">Reportado por {report.reporter_name}</p>
      )}

      <dl className="mt-4 flex flex-col gap-1.5 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-ink-muted">Reportado em</dt>
          <dd className="text-right font-medium text-ink">{formatDate(report.created_at)}</dd>
        </div>
        {report.resolved_at && (
          <div className="flex justify-between gap-3">
            <dt className="text-ink-muted">Solucionado em</dt>
            <dd className="text-right font-medium text-ink">{formatDate(report.resolved_at)}</dd>
          </div>
        )}
      </dl>

      {/* Only open reports take suggestions: a resolved one is already closed. */}
      {report.status === "open" && <SuggestionForm reportId={report.id} />}

      <div className="mt-6">
        <h2 className="font-display text-sm font-semibold text-ink">Localização</h2>
        <div className="mt-2">
          <LazyReportMap
            filters={{}}
            focus={{ lat: report.lat, lng: report.lng, severity: report.severity }}
            fallbackClassName="h-44"
          />
        </div>
      </div>
    </main>
  );
}
