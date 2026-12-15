import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import {
  listPublicReports,
  type PublicReport,
  type PublicReportFilters,
  type Severity,
} from "../../services/reports.ts";
import { DaysOpenBadge, SeverityBadge, StatusBadge } from "./Badges.tsx";

// Default center: Dourados city center (from env, falls back to known coords).
const DEFAULT_LAT = Number(import.meta.env.VITE_MAP_CENTER_LAT ?? "-22.2211");
const DEFAULT_LNG = Number(import.meta.env.VITE_MAP_CENTER_LNG ?? "-54.8056");

// Marker hue encodes severity; border/opacity encode status (open = solid
// white ring, resolved = dimmed with a dark ring), so both are readable.
const SEVERITY_FILL: Record<Severity, string> = {
  low: "#10b981",
  medium: "#f59e0b",
  high: "#ef4444",
};

const TILE_ATTRIBUTION = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

type ReportMapProps = {
  filters: PublicReportFilters;
  // Detail page: show a single static pin instead of the browsable map.
  focus?: { lat: number; lng: number; severity: Severity };
};

export function ReportMap({ filters, focus }: ReportMapProps) {
  if (focus) {
    return <FocusMap focus={focus} />;
  }
  return <BrowseMap filters={filters} />;
}

// Reports the current viewport (bbox) up to the API whenever the map stops
// moving. The first call fires on mount so the initial view is never empty.
function BoundsWatcher({ onBounds }: { onBounds: (bbox: string) => void }) {
  const map = useMap();

  useEffect(() => {
    onBounds(map.getBounds().toBBoxString());
  }, [map, onBounds]);

  useMapEvents({
    moveend() {
      onBounds(map.getBounds().toBBoxString());
    },
  });

  return null;
}

function BrowseMap({ filters }: { filters: PublicReportFilters }) {
  const [reports, setReports] = useState<PublicReport[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [bbox, setBbox] = useState<string | null>(null);

  // Primitive deps on purpose: the filters object is recreated on every
  // parent render, and depending on it would refetch in a loop.
  const neighborhood = filters.neighborhood ?? "";
  const severity = filters.severity ?? "";
  const status = filters.status ?? "";

  useEffect(() => {
    if (!bbox) return;
    let cancelled = false;

    listPublicReports({ neighborhood: neighborhood || undefined, severity: severity || undefined, status: status || undefined, bbox, limit: 100 })
      .then((page) => {
        if (cancelled) return;
        setReports(page.reports);
        setError(null);
      })
      .catch(() => {
        if (cancelled) return;
        setError("Não foi possível carregar os reportes neste mapa.");
      });

    return () => {
      cancelled = true;
    };
  }, [neighborhood, severity, status, bbox]);

  return (
    <div className="relative overflow-hidden rounded-xl border border-neutral-200">
      <MapContainer
        center={[DEFAULT_LAT, DEFAULT_LNG]}
        zoom={13}
        className="h-[60vh] min-h-72 w-full"
      >
        <TileLayer attribution={TILE_ATTRIBUTION} url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <BoundsWatcher onBounds={setBbox} />
        {reports.map((report) => (
          <CircleMarker
            key={report.id}
            center={[report.lat, report.lng]}
            radius={9}
            pathOptions={{
              fillColor: SEVERITY_FILL[report.severity],
              fillOpacity: report.status === "resolved" ? 0.55 : 0.9,
              color: report.status === "resolved" ? "#374151" : "#ffffff",
              weight: 2,
            }}
          >
            <Popup>
              <div className="min-w-48 text-sm">
                <p className="font-semibold text-neutral-900">{report.address_text}</p>
                <p className="text-neutral-600">{report.neighborhood}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <SeverityBadge severity={report.severity} />
                  <StatusBadge status={report.status} />
                </div>
                <div className="mt-1.5">
                  <DaysOpenBadge days={report.days_open} status={report.status} />
                </div>
                <Link
                  to={`/reportes/${report.id}`}
                  className="mt-2 inline-block font-medium text-neutral-900 underline"
                >
                  Ver detalhes
                </Link>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>

      {error && (
        <p
          className="absolute top-2 left-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          role="alert"
        >
          {error}
        </p>
      )}
    </div>
  );
}

function FocusMap({ focus }: { focus: { lat: number; lng: number; severity: Severity } }) {
  return (
    <div className="overflow-hidden rounded-xl border border-neutral-200">
      <MapContainer
        center={[focus.lat, focus.lng]}
        zoom={16}
        className="h-44 w-full"
        scrollWheelZoom={false}
      >
        <TileLayer attribution={TILE_ATTRIBUTION} url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <CircleMarker
          center={[focus.lat, focus.lng]}
          radius={10}
          pathOptions={{
            fillColor: SEVERITY_FILL[focus.severity],
            fillOpacity: 0.9,
            color: "#ffffff",
            weight: 3,
          }}
        />
      </MapContainer>
    </div>
  );
}
