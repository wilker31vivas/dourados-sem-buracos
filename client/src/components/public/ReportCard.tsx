import { Link } from "react-router-dom";
import type { PublicReport } from "../../services/reports.ts";
import { DaysOpenBadge, SeverityBadge, StatusBadge } from "./Badges.tsx";

export function ReportCard({ report }: { report: PublicReport }) {
  const cover = report.photos[0];

  return (
    <li className="overflow-hidden rounded-2xl border border-hairline bg-surface shadow-sm transition-shadow hover:shadow-md">
      <Link to={`/reportes/${report.id}`} className="block p-4">
        {cover && (
          <img
            src={cover.url}
            alt={`Foto do problema em ${report.address_text}`}
            width={1600}
            height={900}
            loading="lazy"
            decoding="async"
            className="aspect-video w-full rounded-lg bg-skeleton object-cover"
          />
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <SeverityBadge severity={report.severity} />
          <StatusBadge status={report.status} />
        </div>

        <h2 className="mt-2 font-display text-base font-semibold text-ink">
          {report.address_text}
        </h2>
        <p className="mt-0.5 text-sm text-ink-muted">{report.neighborhood}</p>

        <div className="mt-3">
          <DaysOpenBadge days={report.days_open} status={report.status} />
        </div>
      </Link>
    </li>
  );
}
