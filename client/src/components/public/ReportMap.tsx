import "leaflet/dist/leaflet.css";
// After leaflet's CSS on purpose: the theme overrides must win the ties.
import "./mapTheme.css";
import { CircleMarker, MapContainer, TileLayer } from "react-leaflet";
import type { PublicReportFilters, Severity } from "../../services/reports.ts";
import { BrowseMap } from "./BrowseMap.tsx";
import { MARKER_RING, SEVERITY_FILL, TILE_ATTRIBUTION, TILE_URL } from "./mapConfig.ts";

export type ReportMapProps = {
  filters: PublicReportFilters;
  // Detail page: show a single static pin instead of the browsable map.
  focus?: { lat: number; lng: number; severity: Severity };
  // Home screen: offer the list as an alternative to the map.
  onShowList?: () => void;
};

export function ReportMap({ filters, focus, onShowList }: ReportMapProps) {
  if (focus) {
    return <FocusMap focus={focus} />;
  }
  return <BrowseMap filters={filters} onShowList={onShowList} />;
}

function FocusMap({ focus }: { focus: { lat: number; lng: number; severity: Severity } }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-hairline">
      <MapContainer
        center={[focus.lat, focus.lng]}
        zoom={16}
        className="h-44 w-full"
        scrollWheelZoom={false}
      >
        <TileLayer attribution={TILE_ATTRIBUTION} url={TILE_URL} className="map-tiles" />
        <CircleMarker
          center={[focus.lat, focus.lng]}
          radius={10}
          pathOptions={{
            fillColor: SEVERITY_FILL[focus.severity],
            fillOpacity: 0.9,
            color: MARKER_RING,
            weight: 3,
          }}
        />
      </MapContainer>
    </div>
  );
}
