import { useEffect, useState } from "react";
import {
  ApiError,
  getNearbyReports,
  type AdminNearbyReport,
  type AdminReportSummary,
} from "../../services/admin.ts";

// Same rule as the backend (z.uuid): RFC 9562, version 1-5, variant bits.
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type DuplicateDialogProps = {
  report: AdminReportSummary;
  // Preselects an original picked from the nearby list in the detail panel.
  initialOriginalId?: string;
  onClose: () => void;
  onConfirm: (duplicateOf: string) => Promise<void>;
};

export function DuplicateDialog({
  report,
  initialOriginalId,
  onClose,
  onConfirm,
}: DuplicateDialogProps) {
  const [nearby, setNearby] = useState<AdminNearbyReport[] | null>(null); // null = loading
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState(initialOriginalId ?? "");
  const [manualId, setManualId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    getNearbyReports(report.id)
      .then((rows) => {
        if (!cancelled) setNearby(rows);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(
          err instanceof ApiError
            ? err.message
            : "Não foi possível buscar reportes próximos.",
        );
      });

    return () => {
      cancelled = true;
    };
  }, [report.id]);

  const manual = manualId.trim();
  const candidate = manual || selectedId;
  const candidateIsValid = UUID_PATTERN.test(candidate);

  async function handleConfirm() {
    if (!candidateIsValid) {
      setError("Selecione um reporte original ou informe um ID válido.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onConfirm(candidate);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível marcar como duplicado.");
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="duplicate-dialog-title"
    >
      <div className="w-full max-w-md rounded-t-hero border border-border bg-surface p-5 shadow-card sm:rounded-hero sm:p-6">
        <h2
          id="duplicate-dialog-title"
          className="font-display text-lg font-semibold text-foreground"
        >
          Marcar como duplicado
        </h2>
        <p className="mt-1 text-sm text-muted">
          {report.address_text} — {report.neighborhood}
        </p>

        <div className="mt-4">
          {nearby === null && !loadError && (
            <p className="text-sm text-muted" role="status">
              Procurando reportes próximos…
            </p>
          )}

          {loadError && (
            <p className="font-display text-sm font-semibold text-danger" role="alert">
              {loadError}
            </p>
          )}

          {nearby !== null && nearby.length === 0 && (
            <p className="text-sm text-muted">
              Nenhum reporte aprovado a até 50 m deste. Use o campo abaixo para informar o
              reporte original.
            </p>
          )}

          {nearby !== null && nearby.length > 0 && (
            <fieldset>
              <legend className="font-display text-sm font-semibold text-foreground">
                Reportes aprovados a até 50 m
              </legend>
              <div className="mt-2 flex max-h-48 flex-col gap-2 overflow-y-auto">
                {nearby.map((row) => {
                  const checked = !manual && selectedId === row.id;
                  return (
                    <label
                      key={row.id}
                      className={`flex min-h-11 items-start gap-2 rounded-control border p-2.5 transition-colors ${
                        checked
                          ? "border-primary bg-canvas"
                          : "border-border-control bg-surface hover:bg-surface-raised"
                      }`}
                    >
                      <input
                        type="radio"
                        name="duplicate-original"
                        checked={checked}
                        onChange={() => {
                          setSelectedId(row.id);
                          setManualId("");
                        }}
                        className="mt-1"
                      />
                      <span>
                        <span className="block text-sm font-semibold text-foreground">
                          {row.address_text}
                        </span>
                        <span className="block text-xs text-muted">
                          {row.neighborhood} · a {Math.round(row.distance_meters)} m
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}
        </div>

        <label className="mt-4 block">
          <span className="font-display text-sm font-semibold text-foreground">
            Ou cole o ID do reporte original
          </span>
          <input
            type="text"
            value={manualId}
            onChange={(event) => setManualId(event.target.value)}
            placeholder="ex.: 3f1a2b3c-4d5e-4f60-8712-131415161718"
            spellCheck={false}
            autoCapitalize="none"
            className="mt-1.5 w-full min-h-11 rounded-control border border-border-control bg-canvas px-3 py-2.5 font-mono text-sm text-foreground transition-colors placeholder:text-muted focus:border-primary"
          />
        </label>

        {error && (
          <p
            className="mt-2 rounded-control border border-danger/40 bg-danger-bg px-3 py-2.5 font-display text-sm font-semibold text-danger"
            role="alert"
          >
            {error}
          </p>
        )}

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-control border border-border-control bg-surface px-4 py-2.5 font-display text-sm font-semibold text-foreground transition-colors hover:bg-surface-raised disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={submitting || !candidateIsValid}
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-control bg-primary px-4 py-2.5 font-display text-sm font-semibold text-on-primary transition-colors hover:bg-primary-hover disabled:opacity-50"
          >
            {submitting ? "Marcando…" : "Marcar duplicado"}
          </button>
        </div>
      </div>
    </div>
  );
}
