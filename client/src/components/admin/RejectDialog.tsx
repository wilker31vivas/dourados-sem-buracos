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
      <div className="w-full max-w-md rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl">
        <h2 id="reject-dialog-title" className="text-lg font-semibold text-neutral-900">
          Rejeitar reporte
        </h2>
        <p className="mt-1 text-sm text-neutral-600">
          {report.address_text} — {report.neighborhood}
        </p>

        <label className="mt-4 block">
          <span className="text-sm font-medium text-neutral-700">Motivo da rejeição *</span>
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            rows={3}
            maxLength={MAX_REASON_LENGTH}
            placeholder="Ex.: a foto não mostra o problema na rua."
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-base text-neutral-900 focus:border-neutral-900 focus:outline-none"
          />
        </label>
        <p className="mt-1 text-xs text-neutral-500">
          {reason.trim().length}/{MAX_REASON_LENGTH}
        </p>

        {error && (
          <p className="mt-2 text-sm text-red-600" role="alert">
            {error}
          </p>
        )}

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="flex-1 rounded-lg border border-neutral-300 px-4 py-2.5 font-medium text-neutral-700 disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void handleConfirm()}
            disabled={submitting}
            className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 font-semibold text-white disabled:opacity-60"
          >
            {submitting ? "Rejeitando…" : "Rejeitar"}
          </button>
        </div>
      </div>
    </div>
  );
}
