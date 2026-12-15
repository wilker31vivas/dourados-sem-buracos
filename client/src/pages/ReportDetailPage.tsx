import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { SeverityBadge, StatusBadge, formatOpenDays } from "../components/public/Badges.tsx";
import { ReportMap } from "../components/public/ReportMap.tsx";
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
        <p className="text-neutral-600" role="status">
          Carregando reporte…
        </p>
      </main>
    );
  }

  if (state.kind === "error") {
    return (
      <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-5 py-10">
        <p className="text-red-600" role="alert">
          {state.notFound ? "Reporte não encontrado." : state.message}
        </p>
        {state.notFound && (
          <p className="mt-2 text-sm text-neutral-600">
            Ele pode ter sido removido ou ainda está em moderação.
          </p>
        )}
        <div className="mt-5 flex gap-3">
          <Link
            to="/"
            className="rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white"
          >
            Voltar ao mapa
          </Link>
          {!state.notFound && (
            <button
              type="button"
              onClick={() => setReloadKey((key) => key + 1)}
              className="rounded-lg border border-neutral-300 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700"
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
        <Link to="/" className="text-sm font-medium text-neutral-600 underline">
          ← Voltar
        </Link>
        <Link
          to="/reportar"
          className="rounded-lg bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-white"
        >
          🕳️ Reportar
        </Link>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <SeverityBadge severity={report.severity} />
        <StatusBadge status={report.status} />
      </div>

      <h1 className="mt-2 text-xl font-semibold text-neutral-900">{report.address_text}</h1>
      <p className="text-sm text-neutral-600">{report.neighborhood}</p>

      {/* The day counter is the headline metric of the whole app. */}
      {report.days_open !== null && (
        <p
          className="mt-3 rounded-xl bg-neutral-900 px-4 py-3 text-base font-semibold text-white"
          role="status"
        >
          <span aria-hidden="true">🕒</span>{" "}
          {report.status === "resolved"
            ? `Ficou aberto por ${formatOpenDays(report.days_open)}`
            : `Reportado há ${formatOpenDays(report.days_open)}`}
        </p>
      )}

      {report.photos.length > 0 && (
        <div className="mt-4">
          <h2 className="text-sm font-semibold text-neutral-900">Fotos</h2>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {report.photos.map((photo, index) => (
              <a key={photo.url} href={photo.url} target="_blank" rel="noreferrer">
                <img
                  src={photo.url}
                  alt={`Foto ${index + 1} do reporte em ${report.address_text}`}
                  loading="lazy"
                  className="aspect-square w-full rounded-lg object-cover"
                />
              </a>
            ))}
          </div>
        </div>
      )}

      {report.description && (
        <p className="mt-4 text-sm text-neutral-700">{report.description}</p>
      )}

      {report.reporter_name && (
        <p className="mt-3 text-xs text-neutral-500">Reportado por {report.reporter_name}</p>
      )}

      <dl className="mt-4 flex flex-col gap-1 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-neutral-500">Reportado em</dt>
          <dd className="text-right text-neutral-900">{formatDate(report.created_at)}</dd>
        </div>
        {report.resolved_at && (
          <div className="flex justify-between gap-3">
            <dt className="text-neutral-500">Solucionado em</dt>
            <dd className="text-right text-neutral-900">{formatDate(report.resolved_at)}</dd>
          </div>
        )}
      </dl>

      {/* Only open reports take suggestions: a resolved one is already closed. */}
      {report.status === "open" && <SuggestionForm reportId={report.id} />}

      <div className="mt-4">
        <h2 className="text-sm font-semibold text-neutral-900">Localização</h2>
        <div className="mt-2">
          <ReportMap
            filters={{}}
            focus={{ lat: report.lat, lng: report.lng, severity: report.severity }}
          />
        </div>
      </div>
    </main>
  );
}
