import { Link } from "react-router-dom";
import type { PublicReport } from "../../services/reports.ts";
import { DaysOpenBadge, SeverityBadge, StatusBadge } from "./Badges.tsx";

export function ReportCard({ report }: { report: PublicReport }) {
  const cover = report.photos[0];

  return (
    <li className="rounded-xl border border-neutral-200 bg-white p-4 shadow-sm">
      <Link to={`/reportes/${report.id}`} className="block">
        {cover && (
          <img
            src={cover.url}
            alt={`Foto do problema em ${report.address_text}`}
            loading="lazy"
            className="aspect-video w-full rounded-lg object-cover"
          />
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <SeverityBadge severity={report.severity} />
          <StatusBadge status={report.status} />
        </div>

        <h2 className="mt-2 font-semibold text-neutral-900">{report.address_text}</h2>
        <p className="text-sm text-neutral-600">{report.neighborhood}</p>

        <div className="mt-2">
          <DaysOpenBadge days={report.days_open} status={report.status} />
        </div>
      </Link>
    </li>
  );
}
