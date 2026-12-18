import { Link } from "react-router-dom";
import type { PublicReport } from "../../services/reports.ts";
import { DaysOpenBadge, SeverityBadge, StatusBadge } from "./Badges.tsx";

type ReportCardProps = {
  report: PublicReport;
  // Home preview nests the cards under its section heading, so they use h3.
  headingLevel?: "h2" | "h3";
};

// Compact horizontal card (thumbnail left, details right) used on /lista and
// in the home "Últimos relatos" preview. Everything sits inside one link, so
// the whole card is a single, large touch target.
export function ReportCard({ report, headingLevel = "h2" }: ReportCardProps) {
  const cover = report.photos[0];
  const Heading = headingLevel;

  return (
    <li className="rounded-card border border-border bg-surface p-3 shadow-card transition-colors hover:border-border-control sm:p-4">
      <Link to={`/reportes/${report.id}`} className="flex gap-3 sm:gap-4">
        {cover ? (
          <img
            src={cover.url}
            alt={`Foto do problema em ${report.address_text}`}
            width={1600}
            height={900}
            loading="lazy"
            decoding="async"
            className="size-24 shrink-0 rounded-control bg-skeleton object-cover sm:size-28"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex size-24 shrink-0 items-center justify-center rounded-control bg-surface-raised text-muted sm:size-28"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-8"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
              <circle cx="9" cy="11" r="1.6" />
              <path d="m5.5 17 4.5-4 3 2.5 2.5-2 3 3.5" />
            </svg>
          </span>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <SeverityBadge severity={report.severity} />
            <StatusBadge status={report.status} />
          </div>

          <Heading className="mt-1.5 line-clamp-2 font-display text-sm leading-snug font-semibold break-words text-foreground sm:text-base">
            {report.address_text}
          </Heading>

          <p className="mt-1 flex items-center gap-1 text-xs text-muted sm:text-sm">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-3.5 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11Z" />
              <circle cx="12" cy="10" r="2.4" />
            </svg>
            {report.neighborhood}
          </p>

          <div className="mt-2">
            <DaysOpenBadge days={report.days_open} status={report.status} />
          </div>
        </div>
      </Link>
    </li>
  );
}
