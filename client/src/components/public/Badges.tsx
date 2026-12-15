import type { PublicReportStatus, Severity } from "../../services/reports.ts";

const SEVERITY_LABEL: Record<Severity, string> = {
  low: "Leve",
  medium: "Moderado",
  high: "Grave",
};

const SEVERITY_CLASS: Record<Severity, string> = {
  low: "bg-emerald-100 text-emerald-800",
  medium: "bg-amber-100 text-amber-800",
  high: "bg-red-100 text-red-800",
};

const STATUS_LABEL: Record<PublicReportStatus, string> = {
  open: "Em aberto",
  resolved: "Resolvido",
};

const STATUS_CLASS: Record<PublicReportStatus, string> = {
  open: "bg-sky-100 text-sky-800",
  resolved: "bg-neutral-200 text-neutral-700",
};

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${SEVERITY_CLASS[severity]}`}
    >
      {SEVERITY_LABEL[severity]}
    </span>
  );
}

export function StatusBadge({ status }: { status: PublicReportStatus }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_CLASS[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

// "1 dia" vs "N dias" in pt-BR.
export function formatOpenDays(days: number): string {
  return days === 1 ? "1 dia" : `${days} dias`;
}

// The counter is the core metric of the app, so it is always visible:
// open reports count from approval to today, resolved ones show how long
// they stayed open ("Ficou aberto por 30 dias").
export function DaysOpenBadge({ days, status }: { days: number | null; status: PublicReportStatus }) {
  if (days === null) {
    return null;
  }
  const text =
    status === "resolved"
      ? `Ficou aberto por ${formatOpenDays(days)}`
      : `Reportado há ${formatOpenDays(days)}`;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-neutral-900 px-2.5 py-1 text-xs font-semibold text-white">
      <span aria-hidden="true">🕒</span>
      {text}
    </span>
  );
}
