import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Circle,
  CircleMarker,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import type { ErrorEvent as LeafletErrorEvent, Map as LeafletMap } from "leaflet";
import { useReportsByBounds } from "../../hooks/useReportsByBounds.ts";
import type { PublicReportFilters } from "../../services/reports.ts";
import {
  DaysOpenBadge,
  SEVERITY_LABEL,
  STATUS_LABEL,
  SeverityBadge,
  StatusBadge,
} from "./Badges.tsx";
import {
  DEFAULT_LAT,
  DEFAULT_LNG,
  TILE_ATTRIBUTION,
  TILE_FAILURE_LIMIT,
  TILE_URL,
  createReportPinIcon,
} from "./mapConfig.ts";
import { MapOverlays } from "./MapOverlays.tsx";

const DEFAULT_HEIGHT = "h-64 sm:h-80 lg:h-[28rem]";

type BrowseMapProps = {
  filters: PublicReportFilters;
  // Switches to the list tab: the map must never be the only way in.
  onShowList?: () => void;
  // Height classes for the map area; the lazy fallback accepts the same value.
  heightClassName?: string;
};

type UserLocation = { lat: number; lng: number; accuracy: number };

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

// Bridges Leaflet's locate() events (fired on the map instance) back to React.
function LocateEvents({
  onFound,
  onError,
}: {
  onFound: (location: UserLocation) => void;
  onError: (error: LeafletErrorEvent) => void;
}) {
  useMapEvents({
    locationfound(event) {
      onFound({
        lat: event.latlng.lat,
        lng: event.latlng.lng,
        accuracy: event.accuracy,
      });
    },
    locationerror(event) {
      onError(event);
    },
  });
  return null;
}

function locateErrorMessage(error: LeafletErrorEvent): string {
  switch (error.code) {
    case 1:
      return "Permissão de localização negada. Libere o acesso nas configurações do navegador.";
    case 3:
      return "Tempo esgotado ao buscar sua localização. Tente novamente.";
    default:
      return "Não foi possível obter sua localização.";
  }
}

export function BrowseMap({
  filters,
  onShowList,
  heightClassName = DEFAULT_HEIGHT,
}: BrowseMapProps) {
  const [bbox, setBbox] = useState<string | null>(null);
  const [tileFailures, setTileFailures] = useState(0);
  const [tileLayerKey, setTileLayerKey] = useState(0);
  const [locating, setLocating] = useState(false);
  const [locateError, setLocateError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);

  const { reports, status, error, reload } = useReportsByBounds({ filters, bbox });

  const tilesBroken = tileFailures >= TILE_FAILURE_LIMIT;

  // The location message is a non-blocking notice: hide it after a few seconds
  // so it does not cover the map forever on small screens.
  useEffect(() => {
    if (!locateError) return;
    const timer = window.setTimeout(() => {
      setLocateError(null);
      setLocating(false);
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [locateError]);

  function retryTiles(): void {
    setTileFailures(0);
    // A new key remounts the tile layer, which re-requests the same viewport.
    setTileLayerKey((key) => key + 1);
  }

  function handleLocate(): void {
    const map = mapRef.current;
    if (!map) return;
    if (!("geolocation" in navigator)) {
      setLocating(false);
      setLocateError("Seu navegador não suporta localização.");
      return;
    }
    setLocateError(null);
    setLocating(true);
    // Leaflet handles the browser prompt, pans the map and emits either
    // locationfound or locationerror on the map instance.
    map.locate({ setView: true, maxZoom: 16, enableHighAccuracy: true, timeout: 10000 });
  }

  function handleLocateFound(location: UserLocation): void {
    setLocating(false);
    setLocateError(null);
    setUserLocation(location);
  }

  function handleLocateError(caught: LeafletErrorEvent): void {
    setLocating(false);
    setLocateError(locateErrorMessage(caught));
  }

  return (
    <div className="relative overflow-hidden rounded-hero border border-border shadow-card">
      <MapContainer
        ref={mapRef}
        center={[DEFAULT_LAT, DEFAULT_LNG]}
        zoom={13}
        className={`${heightClassName} w-full`}
      >
        <TileLayer
          key={tileLayerKey}
          url={TILE_URL}
          attribution={TILE_ATTRIBUTION}
          className="map-tiles"
          eventHandlers={{ tileerror: () => setTileFailures((count) => count + 1) }}
        />
        <BoundsWatcher onBounds={setBbox} onMoveEnd={() => setTileFailures(0)} />
        <LocateEvents onFound={handleLocateFound} onError={handleLocateError} />

        {userLocation && (
          <>
            <Circle
              center={[userLocation.lat, userLocation.lng]}
              radius={Math.max(userLocation.accuracy, 15)}
              interactive={false}
              pathOptions={{ className: "map-user-accuracy", weight: 1, fillOpacity: 0.18 }}
            />
            <CircleMarker
              center={[userLocation.lat, userLocation.lng]}
              radius={7}
              interactive={false}
              pathOptions={{ className: "map-user-dot", weight: 3, fillOpacity: 1 }}
            />
          </>
        )}

        {reports.map((report) => (
          <Marker
            key={report.id}
            position={[report.lat, report.lng]}
            icon={createReportPinIcon(report.severity, report.status)}
            alt={`${report.address_text} — ${SEVERITY_LABEL[report.severity]}, ${STATUS_LABEL[report.status]}`}
            title={report.address_text}
          >
            <Popup>
              <div className="min-w-48 text-sm">
                <p className="font-display font-semibold text-foreground">{report.address_text}</p>
                <p className="text-muted">{report.neighborhood}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <SeverityBadge severity={report.severity} />
                  <StatusBadge status={report.status} />
                </div>
                <div className="mt-1.5">
                  <DaysOpenBadge days={report.days_open} status={report.status} />
                </div>
                <Link
                  to={`/reportes/${report.id}`}
                  className="mt-2 inline-block font-semibold text-primary underline"
                >
                  Ver detalhes
                </Link>
              </div>
            </Popup>
          </Marker>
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
        onLocate={handleLocate}
        locating={locating}
        locateError={locateError}
      />
    </div>
  );
}
