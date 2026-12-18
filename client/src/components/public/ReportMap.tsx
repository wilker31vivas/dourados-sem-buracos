import "leaflet/dist/leaflet.css";
// After leaflet's CSS on purpose: the theme overrides must win the ties.
import "./mapTheme.css";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import type { PublicReportFilters, PublicReportStatus, Severity } from "../../services/reports.ts";
import { BrowseMap } from "./BrowseMap.tsx";
import { TILE_ATTRIBUTION, TILE_URL, createReportPinIcon } from "./mapConfig.ts";

export type ReportMapProps = {
  filters: PublicReportFilters;
  // Detail page: show a single static pin instead of the browsable map.
  focus?: { lat: number; lng: number; severity: Severity; status: PublicReportStatus };
  // Home screen: offer the list as an alternative to the map.
  onShowList?: () => void;
  // Height classes for the browsable map (shared with LazyReportMap fallback).
  heightClassName?: string;
};

export function ReportMap({ filters, focus, onShowList, heightClassName }: ReportMapProps) {
  if (focus) {
    return <FocusMap focus={focus} />;
  }
  return (
    <BrowseMap filters={filters} onShowList={onShowList} heightClassName={heightClassName} />
  );
}

function FocusMap({
  focus,
}: {
  focus: { lat: number; lng: number; severity: Severity; status: PublicReportStatus };
}) {
  return (
    <div className="overflow-hidden rounded-hero border border-border shadow-card">
      <MapContainer
        center={[focus.lat, focus.lng]}
        zoom={16}
        className="h-44 w-full"
        scrollWheelZoom={false}
      >
        <TileLayer attribution={TILE_ATTRIBUTION} url={TILE_URL} className="map-tiles" />
        <Marker
          position={[focus.lat, focus.lng]}
          icon={createReportPinIcon(focus.severity, focus.status)}
          interactive={false}
        />
      </MapContainer>
    </div>
  );
}
