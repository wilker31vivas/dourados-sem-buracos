import type { ReactNode } from "react";
import type { PublicReportStatus, Severity } from "../../services/reports.ts";

export const SEVERITY_LABEL: Record<Severity, string> = {
  low: "Leve",
  medium: "Moderado",
  high: "Grave",
};

// Color is never the only signal: every badge also carries an icon and its
// pt-BR label, so it survives greyscale, low vision and color blindness.
const SEVERITY_CLASS: Record<Severity, string> = {
  low: "border-sev-low-fg/30 bg-sev-low-bg text-sev-low-fg",
  medium: "border-sev-med-fg/30 bg-sev-med-bg text-sev-med-fg",
  high: "border-sev-high-fg/30 bg-sev-high-bg text-sev-high-fg",
};

const SEVERITY_ICON: Record<Severity, ReactNode> = {
  low: <circle cx="8" cy="8" r="4.5" />,
  medium: <path d="M8 2.5 14 13H2Z" strokeLinejoin="round" />,
  high: <path d="M5.5 2h5L14 5.5v5L10.5 14h-5L2 10.5v-5Z" strokeLinejoin="round" />,
};

export const STATUS_LABEL: Record<PublicReportStatus, string> = {
  open: "Em aberto",
  resolved: "Resolvido",
};

const STATUS_CLASS: Record<PublicReportStatus, string> = {
  open: "border-open-fg/30 bg-open-bg text-open-fg",
  resolved: "border-success-fg/30 bg-success-bg text-success-fg",
};

const STATUS_ICON: Record<PublicReportStatus, ReactNode> = {
  open: (
    <>
      <circle cx="8" cy="8" r="6" />
      <path d="M8 4.5V8l2.5 1.5" strokeLinecap="round" />
    </>
  ),
  resolved: <path d="M3 8.5 6.5 12 13 4.5" strokeLinecap="round" strokeLinejoin="round" />,
};

function BadgeIcon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-3.5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      {children}
    </svg>
  );
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-display text-xs font-semibold ${SEVERITY_CLASS[severity]}`}
    >
      <BadgeIcon>{SEVERITY_ICON[severity]}</BadgeIcon>
      {SEVERITY_LABEL[severity]}
    </span>
  );
}

export function StatusBadge({ status }: { status: PublicReportStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-display text-xs font-semibold ${STATUS_CLASS[status]}`}
    >
      <BadgeIcon>{STATUS_ICON[status]}</BadgeIcon>
      {STATUS_LABEL[status]}
    </span>
  );
}

// "1 dia" vs "N dias" in pt-BR.
export function formatOpenDays(days: number): string {
  return days === 1 ? "1 dia" : `${days} dias`;
}

// The days-open counter is the core metric of the app, so it is always
// visible: open reports show how long they have been waiting (loud ink block,
// tabular figures), resolved ones keep the same shape but recede.
export function DaysOpenBadge({ days, status }: { days: number | null; status: PublicReportStatus }) {
  if (days === null) {
    return null;
  }
  const isOpen = status === "open";
  const prefix = isOpen ? "Reportado há" : "Ficou aberto por";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-display text-xs font-semibold ${
        isOpen ? "bg-inverse text-on-inverse" : "border border-border bg-canvas text-muted"
      }`}
    >
      <BadgeIcon>
        <circle cx="8" cy="8" r="6" />
        <path d="M8 4.5V8l2.5 1.5" strokeLinecap="round" />
      </BadgeIcon>
      <span>{prefix}</span>
      <span className={`text-sm font-bold tabular-nums ${isOpen ? "" : "text-success-fg"}`}>
        {days}
      </span>
      <span>{days === 1 ? "dia" : "dias"}</span>
    </span>
  );
}
