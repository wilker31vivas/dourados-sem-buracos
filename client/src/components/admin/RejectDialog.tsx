import { useState } from "react";
import type { AdminReportSummary } from "../../services/admin.ts";

type RejectDialogProps = {
  report: AdminReportSummary;
  onClose: () => void;
  // Resolves on success (the parent closes the dialog); rejects with ApiError
  // so the message stays inside the dialog.
  onConfirm: (reason: string) => Promise<void>;
};

const MIN_REASON_LENGTH = 3;
const MAX_REASON_LENGTH = 500;

export function RejectDialog({ report, onClose, onConfirm }: RejectDialogProps) {
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm() {
    const trimmed = reason.trim();
    if (trimmed.length < MIN_REASON_LENGTH) {
      setError(`Informe o motivo com pelo menos ${MIN_REASON_LENGTH} caracteres.`);
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onConfirm(trimmed);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível rejeitar o reporte.");
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reject-dialog-title"
    >
      <div className="w-full max-w-md rounded-t-hero border border-border bg-surface p-5 shadow-card sm:rounded-hero sm:p-6">
        <h2
          id="reject-dialog-title"
          className="font-display text-lg font-semibold text-foreground"
        >
          Rejeitar reporte
        </h2>
        <p className="mt-1 text-sm text-muted">
          {report.address_text} — {report.neighborhood}
        </p>

        <label className="mt-4 block">
          <span className="font-display text-sm font-semibold text-foreground">Motivo da rejeição *</span>
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={3}
            maxLength={MAX_REASON_LENGTH}
            placeholder="Ex.: a foto não mostra o problema na rua."
            className="mt-1.5 w-full min-h-11 rounded-control border border-border-control bg-canvas px-3 py-2.5 text-base text-foreground transition-colors placeholder:text-muted focus:border-primary"
          />
        </label>
        <p className="mt-1 text-xs text-muted">
          {reason.trim().length}/{MAX_REASON_LENGTH}
        </p>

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
            disabled={submitting}
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-control border border-danger/40 bg-danger-bg px-4 py-2.5 font-display text-sm font-semibold text-danger transition-colors disabled:opacity-60"
          >
            {submitting ? "Rejeitando…" : "Rejeitar"}
          </button>
        </div>
      </div>
    </div>
  );
}
