import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ThemeToggle } from "../components/ThemeToggle.tsx";
import { DuplicateDialog } from "../components/admin/DuplicateDialog.tsx";
import { RejectDialog } from "../components/admin/RejectDialog.tsx";
import { EmptyState } from "../components/feedback/EmptyState.tsx";
import { Logo } from "../components/layout/Logo.tsx";
import { SeverityBadge } from "../components/public/Badges.tsx";
import {
  ApiError,
  acceptSuggestion,
  approveReport,
  dismissSuggestion,
  getAdminReport,
  getMe,
  getNearbyReports,
  listAdminReports,
  listResolutionSuggestions,
  logout,
  markDuplicateReport,
  rejectReport,
  resolveReport,
  type Admin,
  type AdminNearbyReport,
  type AdminReportDetail,
  type AdminReportSummary,
  type ResolutionSuggestion,
} from "../services/admin.ts";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

type DuplicateTarget = {
  report: AdminReportSummary;
  initialOriginalId?: string;
};

// Three tabs in one panel: the moderation queue (pending), open reports that
// can be closed manually, and pending resolution suggestions.
type Tab = "pending" | "open" | "suggestions";

const TABS: { id: Tab; label: string }[] = [
  { id: "pending", label: "Pendentes" },
  { id: "open", label: "Abertos" },
  { id: "suggestions", label: "Sugestões" },
];

export default function AdminQueuePage() {
  const navigate = useNavigate();

  const [admin, setAdmin] = useState<Admin | null>(null);
  const [reports, setReports] = useState<AdminReportSummary[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ok" | "error">("loading");
  const [loadError, setLoadError] = useState<string | null>(null);

  const [tab, setTab] = useState<Tab>("pending");
  const [suggestions, setSuggestions] = useState<ResolutionSuggestion[]>([]);
  const [tabLoading, setTabLoading] = useState(false);
  const [tabError, setTabError] = useState<string | null>(null);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminReportDetail | null>(null);
  const [nearby, setNearby] = useState<AdminNearbyReport[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  // Guards against a slow detail request landing after the user collapsed it
  // or opened another card.
  const expandedRef = useRef<string | null>(null);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<AdminReportSummary | null>(null);
  const [duplicateTarget, setDuplicateTarget] = useState<DuplicateTarget | null>(null);

  function handleSessionExpired() {
    navigate("/admin", { replace: true });
  }

  function toErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof ApiError) {
      if (error.code === "UNAUTHORIZED") {
        handleSessionExpired();
      }
      return error.message;
    }
    return fallback;
  }

  async function fetchQueue(): Promise<AdminReportSummary[]> {
    return listAdminReports("pending");
  }

  // Initial load: identity + queue in parallel.
  useEffect(() => {
    let cancelled = false;

    Promise.all([getMe(), fetchQueue()])
      .then(([who, list]) => {
        if (cancelled) return;
        setAdmin(who);
        setReports(list);
        setLoadState("ok");
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setLoadState("error");
        setLoadError(toErrorMessage(error, "Não foi possível carregar a fila de moderação."));
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Loads whichever list the given tab shows. Suggestions live in their own
  // state because their rows are a different shape from reports.
  async function loadTabData(next: Tab): Promise<void> {
    if (next === "suggestions") {
      setSuggestions(await listResolutionSuggestions("pending"));
      return;
    }
    setReports(await listAdminReports(next));
  }

  async function reloadCurrentTab(): Promise<void> {
    try {
      if (tab === "suggestions") {
        setSuggestions(await listResolutionSuggestions("pending"));
        return;
      }
      const list = await listAdminReports(tab);
      setReports(list);
      // A moderated card disappears from the pending queue: drop its panel.
      if (expandedId && !list.some((report) => report.id === expandedId)) {
        expandedRef.current = null;
        setExpandedId(null);
        setDetail(null);
        setNearby([]);
      }
    } catch {
      // Keep the current list on a transient refresh failure.
    }
  }

  function switchTab(next: Tab) {
    if (next === tab) return;
    // Collapsing the detail panel when leaving the pending tab avoids showing
    // a stale expanded card after coming back.
    if (tab === "pending" && next !== "pending") {
      expandedRef.current = null;
      setExpandedId(null);
      setDetail(null);
      setNearby([]);
      setDetailError(null);
    }
    setTab(next);
    setFlash(null);
    setActionError(null);
    setTabError(null);
    setTabLoading(true);
    loadTabData(next)
      .catch((error: unknown) => {
        setTabError(toErrorMessage(error, "Não foi possível carregar esta aba."));
      })
      .finally(() => {
        setTabLoading(false);
      });
  }

  async function runAction(
    report: AdminReportSummary,
    action: () => Promise<void>,
    successMessage: string,
  ): Promise<void> {
    setBusyId(report.id);
    setActionError(null);
    setFlash(null);
    try {
      await action();
      setFlash(successMessage);
      await reloadCurrentTab();
    } finally {
      setBusyId(null);
    }
  }

  function handleApprove(report: AdminReportSummary) {
    runAction(report, () => approveReport(report.id), "Reporte aprovado.").catch(
      (error: unknown) => {
        setActionError(toErrorMessage(error, "Não foi possível aprovar o reporte."));
      },
    );
  }

  function handleResolve(report: AdminReportSummary) {
    runAction(report, () => resolveReport(report.id), "Reporte marcado como solucionado.").catch(
      (error: unknown) => {
        setActionError(toErrorMessage(error, "Não foi possível solucionar o reporte."));
      },
    );
  }

  // Suggestions run their own action loop: their busy state and success
  // messages are per suggestion, not per report card.
  async function runSuggestionAction(
    suggestion: ResolutionSuggestion,
    action: () => Promise<void>,
    successMessage: string,
  ): Promise<void> {
    setBusyId(suggestion.id);
    setActionError(null);
    setFlash(null);
    try {
      await action();
      setFlash(successMessage);
      await reloadCurrentTab();
    } catch (error) {
      setActionError(toErrorMessage(error, "Não foi possível concluir a ação."));
    } finally {
      setBusyId(null);
    }
  }

  function handleAcceptSuggestion(suggestion: ResolutionSuggestion) {
    void runSuggestionAction(
      suggestion,
      () => acceptSuggestion(suggestion.id),
      "Sugestão aceita: reporte marcado como solucionado.",
    );
  }

  function handleDismissSuggestion(suggestion: ResolutionSuggestion) {
    void runSuggestionAction(
      suggestion,
      () => dismissSuggestion(suggestion.id),
      "Sugestão descartada.",
    );
  }

  async function confirmReject(reason: string): Promise<void> {
    if (!rejectTarget) return;
    try {
      await runAction(
        rejectTarget,
        () => rejectReport(rejectTarget.id, reason),
        "Reporte rejeitado.",
      );
      setRejectTarget(null);
    } catch (error) {
      // The dialog shows the message; only redirect on an expired session.
      toErrorMessage(error, "Não foi possível rejeitar o reporte.");
      throw error;
    }
  }

  async function confirmDuplicate(duplicateOf: string): Promise<void> {
    if (!duplicateTarget) return;
    try {
      await runAction(
        duplicateTarget.report,
        () => markDuplicateReport(duplicateTarget.report.id, duplicateOf),
        "Reporte marcado como duplicado.",
      );
      setDuplicateTarget(null);
    } catch (error) {
      toErrorMessage(error, "Não foi possível marcar como duplicado.");
      throw error;
    }
  }

  function toggleDetails(report: AdminReportSummary) {
    if (expandedId === report.id) {
      expandedRef.current = null;
      setExpandedId(null);
      setDetail(null);
      setNearby([]);
      setDetailError(null);
      return;
    }

    const id = report.id;
    expandedRef.current = id;
    setExpandedId(id);
    setDetail(null);
    setNearby([]);
    setDetailError(null);
    setDetailLoading(true);

    Promise.all([getAdminReport(id), getNearbyReports(id)])
      .then(([full, rows]) => {
        if (expandedRef.current !== id) return;
        setDetail(full);
        setNearby(rows);
      })
      .catch((error: unknown) => {
        if (expandedRef.current !== id) return;
        setDetailError(toErrorMessage(error, "Não foi possível carregar os detalhes."));
      })
      .finally(() => {
        if (expandedRef.current === id) setDetailLoading(false);
      });
  }

  async function handleLogout() {
    try {
      await logout();
    } finally {
      navigate("/admin", { replace: true });
    }
  }

  if (loadState === "loading") {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-4 py-10 sm:px-6">
        <p className="font-display text-muted" role="status">
          Carregando a fila de moderação…
        </p>
      </main>
    );
  }

  if (loadState === "error") {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-4 py-10 sm:px-6">
        <div className="rounded-card border border-danger/40 bg-danger-bg p-6 text-center">
          <p className="font-display font-semibold text-danger" role="alert">
            {loadError}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 inline-flex min-h-11 items-center rounded-control bg-primary px-5 py-2.5 font-display font-semibold text-on-primary shadow-glow-primary transition-colors hover:bg-primary-hover"
          >
            Tentar novamente
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-dvh w-full max-w-page px-4 py-6 sm:px-6">
      <header className="mb-5">
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center gap-2.5 rounded-control font-display text-base leading-[1.05] font-bold tracking-tight text-foreground sm:gap-3 sm:text-xl"
          >
            <Logo className="size-9 shrink-0 sm:size-10" />
            <span className="flex flex-col">
              <span>Dourados</span>
              <span>
                Sem <span className="text-primary">Buracos</span>
              </span>
            </span>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex min-h-11 items-center rounded-control border border-border-control bg-surface px-3.5 font-display text-sm font-semibold text-foreground transition-colors hover:bg-surface-raised"
            >
              Sair
            </button>
          </div>
        </div>

        <div className="mt-4 border-t border-border pt-4">
          <p className="text-xs font-semibold tracking-widest text-muted uppercase">Dourados, MS</p>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-2">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Fila de moderação
            </h1>
            {admin && <p className="text-sm text-muted">{admin.email}</p>}
          </div>
        </div>
      </header>

      {flash && (
        <div
          className="mb-3 rounded-control bg-success px-3 py-2.5 font-display text-sm font-semibold text-on-success"
          role="status"
        >
          {flash}
        </div>
      )}

      {actionError && (
        <div
          className="mb-3 rounded-control border border-danger/40 bg-danger-bg px-3 py-2.5 font-display text-sm font-semibold text-danger"
          role="alert"
        >
          {actionError}
        </div>
      )}

      <nav className="mb-4 flex flex-wrap gap-2" aria-label="Abas do painel">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => switchTab(item.id)}
            aria-current={tab === item.id ? "page" : undefined}
            className={`min-h-11 flex-1 rounded-control px-3 py-2.5 font-display text-sm font-semibold transition-colors ${
              tab === item.id
                ? "bg-primary text-on-primary shadow-glow-primary"
                : "border border-border-control bg-surface text-foreground hover:bg-surface-raised"
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {tabError && (
        <div
          className="mb-3 rounded-control border border-danger/40 bg-danger-bg px-3 py-2.5 font-display text-sm font-semibold text-danger"
          role="alert"
        >
          {tabError}
        </div>
      )}

      {tabLoading ? (
        <p className="text-sm text-muted" role="status">
          Carregando…
        </p>
      ) : tab === "suggestions" ? (
        suggestions.length === 0 ? (
          <EmptyState title="Nenhuma sugestão pendente." />
        ) : (
          <>
            <p className="mb-3 text-sm text-muted">
              {suggestions.length}{" "}
              {suggestions.length === 1
                ? "sugestão aguardando"
                : "sugestões aguardando"}{" "}
              análise.
            </p>
            <ul className="flex flex-col gap-3">
              {suggestions.map((suggestion) => {
                const busy = busyId !== null;
                // Suggestions are only created on open reports, so the report
                // behind a pending suggestion is either open or resolved.
                const reportClosed = suggestion.report_status !== "open";

                return (
                  <li
                    key={suggestion.id}
                    className="rounded-card border border-border bg-surface p-4 shadow-card sm:p-5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <SeverityBadge severity={suggestion.severity} />
                      <span className="text-xs text-muted">
                        Sugerido em {formatDate(suggestion.created_at)}
                      </span>
                      {reportClosed && (
                        <span className="rounded-full bg-success px-2.5 py-0.5 font-display text-xs font-semibold text-on-success">
                          Reporte já solucionado
                        </span>
                      )}
                    </div>

                    <h2 className="mt-2 font-display text-base font-semibold text-foreground">
                      {suggestion.address_text}
                    </h2>
                    <p className="text-sm text-muted">{suggestion.neighborhood}</p>

                    {suggestion.comment && (
                      <p className="mt-3 rounded-control border border-border bg-canvas p-3 text-sm text-foreground">
                        {suggestion.comment}
                      </p>
                    )}

                    {suggestion.photo_url && (
                      <a href={suggestion.photo_url} target="_blank" rel="noreferrer">
                        <img
                          src={suggestion.photo_url}
                          alt={`Foto da solução em ${suggestion.address_text}`}
                          loading="lazy"
                          className="mt-3 aspect-video w-full rounded-control object-cover"
                        />
                      </a>
                    )}

                    <div className="mt-4 flex flex-wrap gap-2">
                      {!reportClosed && (
                        <button
                          type="button"
                          onClick={() => handleAcceptSuggestion(suggestion)}
                          disabled={busy}
                          className="min-h-11 rounded-control bg-success px-3 py-2.5 font-display text-sm font-semibold text-on-success transition-colors hover:opacity-90 disabled:opacity-50"
                        >
                          Aceitar e solucionar
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDismissSuggestion(suggestion)}
                        disabled={busy}
                        className="inline-flex min-h-11 items-center rounded-control border border-border-control bg-surface px-3 py-2.5 font-display text-sm font-semibold text-foreground transition-colors hover:bg-surface-raised disabled:opacity-50"
                      >
                        Descartar
                      </button>
                      <Link
                        to={`/reportes/${suggestion.report_id}`}
                        className="inline-flex min-h-11 items-center rounded-control border border-border-control bg-surface px-3 py-2.5 font-display text-sm font-semibold text-foreground transition-colors hover:bg-surface-raised"
                      >
                        Ver reporte
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )
      ) : tab === "open" ? (
        reports.length === 0 ? (
          <EmptyState title="Nenhum reporte aberto." />
        ) : (
          <>
            <p className="mb-3 text-sm text-muted">
              {reports.length}{" "}
              {reports.length === 1 ? "reporte aberto" : "reportes abertos"} sem solução.
            </p>
            <ul className="flex flex-col gap-3">
              {reports.map((report) => {
                const busy = busyId !== null;

                return (
                  <li
                    key={report.id}
                    className="rounded-card border border-border bg-surface p-4 shadow-card sm:p-5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <SeverityBadge severity={report.severity} />
                      <span className="text-xs text-muted">
                        Reportado em {formatDate(report.created_at)}
                      </span>
                    </div>

                    <h2 className="mt-2 font-display text-base font-semibold text-foreground">{report.address_text}</h2>
                    <p className="text-sm text-muted">{report.neighborhood}</p>

                    {report.photos[0] && (
                      <img
                        src={report.photos[0].url}
                        alt={`Foto do problema em ${report.address_text}`}
                        className="mt-3 aspect-video w-full rounded-control object-cover"
                      />
                    )}

                    {report.description && (
                      <p className="mt-3 text-sm leading-relaxed text-foreground">{report.description}</p>
                    )}

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleResolve(report)}
                        disabled={busy}
                        className="min-h-11 rounded-control bg-success px-3 py-2.5 font-display text-sm font-semibold text-on-success transition-colors hover:opacity-90 disabled:opacity-50"
                      >
                        Marcar como solucionado
                      </button>
                      <Link
                        to={`/reportes/${report.id}`}
                        className="inline-flex min-h-11 items-center rounded-control border border-border-control bg-surface px-3 py-2.5 font-display text-sm font-semibold text-foreground transition-colors hover:bg-surface-raised"
                      >
                        Ver reporte
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )
      ) : (
        <>
          {reports.length === 0 ? (
            <EmptyState title="Nenhum reporte pendente de moderação." />
          ) : (
            <p className="mb-3 text-sm text-muted">
              {reports.length}{" "}
              {reports.length === 1 ? "reporte aguardando" : "reportes aguardando"} revisão.
            </p>
          )}

          <ul className="flex flex-col gap-3">
            {reports.map((report) => {
              const expanded = expandedId === report.id;
              const busy = busyId !== null;

              return (
                <li
                  key={report.id}
                  className="rounded-card border border-border bg-surface p-4 shadow-card sm:p-5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge severity={report.severity} />
                    <span className="text-xs text-muted">
                      Reportado em {formatDate(report.created_at)}
                    </span>
                  </div>

                  <h2 className="mt-2 font-display text-base font-semibold text-foreground">{report.address_text}</h2>
                  <p className="text-sm text-muted">{report.neighborhood}</p>

                  {report.photos[0] && (
                    <img
                      src={report.photos[0].url}
                      alt={`Foto do problema em ${report.address_text}`}
                      className="mt-3 aspect-video w-full rounded-control object-cover"
                    />
                  )}

                  {report.description && (
                    <p className="mt-3 text-sm leading-relaxed text-foreground">{report.description}</p>
                  )}

                  {report.reporter_name && (
                    <p className="mt-2 text-xs text-muted">
                      Reportado por {report.reporter_name}
                    </p>
                  )}

                  <div className="mt-4 grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleApprove(report)}
                      disabled={busy}
                      className="inline-flex min-h-11 items-center justify-center rounded-control bg-success px-2.5 py-2.5 font-display text-sm font-semibold text-on-success transition-colors hover:opacity-90 disabled:opacity-50"
                    >
                      Aprovar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActionError(null);
                        setRejectTarget(report);
                      }}
                      disabled={busy}
                      className="inline-flex min-h-11 items-center justify-center rounded-control border border-danger/40 bg-danger-bg px-2.5 py-2.5 font-display text-sm font-semibold text-danger disabled:opacity-50"
                    >
                      Rejeitar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActionError(null);
                        setDuplicateTarget({ report });
                      }}
                      disabled={busy}
                      className="inline-flex min-h-11 items-center justify-center rounded-control border border-sev-med-fg/40 bg-sev-med-bg px-2.5 py-2.5 font-display text-sm font-semibold text-sev-med-fg disabled:opacity-50"
                    >
                      Duplicado
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleDetails(report)}
                    className="mt-3 inline-flex min-h-11 items-center rounded-control border border-border-control bg-surface px-3 font-display text-sm font-semibold text-foreground transition-colors hover:bg-surface-raised"
                  >
                    {expanded ? "Ocultar detalhes" : "Ver detalhes"}
                  </button>

                  {expanded && (
                    <div className="mt-3 border-t border-border pt-3">
                      {detailLoading && (
                        <p className="text-sm text-muted" role="status">
                          Carregando detalhes…
                        </p>
                      )}

                      {detailError && (
                        <div>
                          <p className="text-sm font-semibold text-danger" role="alert">
                            {detailError}
                          </p>
                          <button
                            type="button"
                            onClick={() => toggleDetails(report)}
                            className="mt-1 inline-flex min-h-11 items-center font-display text-sm font-semibold text-primary underline"
                          >
                            Tentar novamente
                          </button>
                        </div>
                      )}

                      {detail && (
                        <div className="flex flex-col gap-4">
                          {detail.photos.length > 0 && (
                            <div>
                              <h3 className="font-display text-sm font-semibold text-foreground">Fotos</h3>
                              <div className="mt-2 grid grid-cols-3 gap-2">
                                {detail.photos.map((photo, index) => (
                                  <a
                                    key={photo.url}
                                    href={photo.url}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    <img
                                      src={photo.url}
                                      alt={`Foto ${index + 1} do reporte`}
                                      className="aspect-square w-full rounded-control object-cover"
                                    />
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}

                          <dl className="flex flex-col gap-1 text-sm">
                            <div className="flex justify-between gap-3">
                              <dt className="text-muted">Contato</dt>
                              <dd className="text-right font-medium text-foreground">
                                {detail.reporter_contact ?? "não informado"}
                              </dd>
                            </div>
                            <div className="flex justify-between gap-3">
                              <dt className="text-muted">Reportado por</dt>
                              <dd className="text-right font-medium text-foreground">
                                {detail.reporter_name ?? "anônimo"}
                              </dd>
                            </div>
                            <div className="flex justify-between gap-3">
                              <dt className="text-muted">Criado em</dt>
                              <dd className="text-right font-medium text-foreground">
                                {formatDate(detail.created_at)}
                              </dd>
                            </div>
                            <div className="flex justify-between gap-3">
                              <dt className="text-muted">Coordenadas</dt>
                              <dd className="font-mono text-xs text-foreground">
                                {detail.lat.toFixed(5)}, {detail.lng.toFixed(5)}
                              </dd>
                            </div>
                          </dl>

                          <div>
                            <h3 className="font-display text-sm font-semibold text-foreground">
                              Possíveis duplicados (até 50 m)
                            </h3>

                            {nearby.length === 0 ? (
                              <p className="mt-1 text-sm text-muted">
                                Nenhum reporte aprovado nas proximidades.
                              </p>
                            ) : (
                              <ul className="mt-2 flex flex-col gap-2">
                                {nearby.map((row) => (
                                  <li
                                    key={row.id}
                                    className="flex items-center justify-between gap-3 rounded-control border border-border bg-canvas p-2.5"
                                  >
                                    <span>
                                      <span className="block text-sm font-semibold text-foreground">
                                        {row.address_text}
                                      </span>
                                      <span className="block text-xs text-muted">
                                        {row.neighborhood} · a {Math.round(row.distance_meters)} m
                                      </span>
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setDuplicateTarget({ report, initialOriginalId: row.id })
                                      }
                                      disabled={busy}
                                      className="inline-flex min-h-11 shrink-0 items-center rounded-control border border-sev-med-fg/40 bg-sev-med-bg px-3 py-2 font-display text-xs font-semibold text-sev-med-fg disabled:opacity-50"
                                    >
                                      Marcar duplicado
                                    </button>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}

      {rejectTarget && (
        <RejectDialog
          report={rejectTarget}
          onClose={() => setRejectTarget(null)}
          onConfirm={confirmReject}
        />
      )}

      {duplicateTarget && (
        <DuplicateDialog
          report={duplicateTarget.report}
          initialOriginalId={duplicateTarget.initialOriginalId}
          onClose={() => setDuplicateTarget(null)}
          onConfirm={confirmDuplicate}
        />
      )}
    </main>
  );
}
