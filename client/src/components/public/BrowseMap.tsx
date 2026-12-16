import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CircleMarker, MapContainer, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { useReportsByBounds } from "../../hooks/useReportsByBounds.ts";
import type { PublicReportFilters } from "../../services/reports.ts";
import { DaysOpenBadge, SeverityBadge, StatusBadge } from "./Badges.tsx";
import {
  DEFAULT_LAT,
  DEFAULT_LNG,
  MARKER_RING,
  SEVERITY_FILL,
  TILE_ATTRIBUTION,
  TILE_FAILURE_LIMIT,
  TILE_URL,
} from "./mapConfig.ts";
import { MapOverlays } from "./MapOverlays.tsx";

type BrowseMapProps = {
  filters: PublicReportFilters;
  // Switches to the list tab: the map must never be the only way in.
  onShowList?: () => void;
};

// Reports the current viewport (bbox) up to the API whenever the map stops
// moving. The first call fires on mount so the initial view is never empty.
function BoundsWatcher({
  onBounds,
  onMoveEnd,
}: {
  onBounds: (bbox: string) => void;
  onMoveEnd: () => void;
}) {
  const map = useMap();

  useEffect(() => {
    onBounds(map.getBounds().toBBoxString());
  }, [map, onBounds]);

  useMapEvents({
    moveend() {
      onBounds(map.getBounds().toBBoxString());
      onMoveEnd();
    },
  });

  return null;
}

export function BrowseMap({ filters, onShowList }: BrowseMapProps) {
  const [bbox, setBbox] = useState<string | null>(null);
  const [tileFailures, setTileFailures] = useState(0);
  const [tileLayerKey, setTileLayerKey] = useState(0);

  const { reports, status, error, reload } = useReportsByBounds({ filters, bbox });

  const tilesBroken = tileFailures >= TILE_FAILURE_LIMIT;

  function retryTiles(): void {
    setTileFailures(0);
    // A new key remounts the tile layer, which re-requests the same viewport.
    setTileLayerKey((key) => key + 1);
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border border-hairline">
      <MapContainer
        center={[DEFAULT_LAT, DEFAULT_LNG]}
        zoom={13}
        className="h-[60vh] min-h-72 w-full"
      >
        <TileLayer
          key={tileLayerKey}
          url={TILE_URL}
          attribution={TILE_ATTRIBUTION}
          className="map-tiles"
          eventHandlers={{ tileerror: () => setTileFailures((count) => count + 1) }}
        />
        <BoundsWatcher onBounds={setBbox} onMoveEnd={() => setTileFailures(0)} />
        {reports.map((report) => (
          <CircleMarker
            key={report.id}
            center={[report.lat, report.lng]}
            radius={10}
            pathOptions={{
              fillColor: SEVERITY_FILL[report.severity],
              // Status reads as weight + dash + opacity, never as colour alone.
              fillOpacity: report.status === "resolved" ? 0.45 : 0.95,
              color: MARKER_RING,
              weight: report.status === "resolved" ? 2 : 3,
              dashArray: report.status === "resolved" ? "4 4" : undefined,
            }}
          >
            <Popup>
              <div className="min-w-48 text-sm">
                <p className="font-display font-semibold text-ink">{report.address_text}</p>
                <p className="text-ink-muted">{report.neighborhood}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <SeverityBadge severity={report.severity} />
                  <StatusBadge status={report.status} />
                </div>
                <div className="mt-1.5">
                  <DaysOpenBadge days={report.days_open} status={report.status} />
                </div>
                <Link
                  to={`/reportes/${report.id}`}
                  className="mt-2 inline-block font-semibold text-brand underline"
                >
                  Ver detalhes
                </Link>
              </div>
            </Popup>
          </CircleMarker>
        ))}
      </MapContainer>

      <MapOverlays
        status={status}
        reportCount={reports.length}
        error={error}
        tilesBroken={tilesBroken}
        onRetry={reload}
        onRetryTiles={retryTiles}
        onShowList={onShowList}
      />
    </div>
  );
}
