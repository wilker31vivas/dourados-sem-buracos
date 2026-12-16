import type { Severity } from "../../services/reports.ts";

// Default center: Dourados city center (from env, falls back to known coords).
export const DEFAULT_LAT = Number(import.meta.env.VITE_MAP_CENTER_LAT ?? "-22.2211");
export const DEFAULT_LNG = Number(import.meta.env.VITE_MAP_CENTER_LNG ?? "-54.8056");

// Marker hue encodes severity; border/opacity encode status (open = solid ink
// ring, resolved = dimmed with a dashed ring), so both are readable. The fills
// are the same colours as the severity badges, and they clear 3:1 against a
// light OSM tile (5.9 / 4.2 / 5.4).
export const SEVERITY_FILL: Record<Severity, string> = {
  low: "#166534",
  medium: "#b45309",
  high: "#b91c1c",
};

// Ink ring separates the marker from the basemap; in dark mode mapTheme.css
// repaints it to paper, because ink would disappear on a dark tile.
export const MARKER_RING = "#1f1a15";

export const TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
export const TILE_ATTRIBUTION = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

// A single failed tile is normal on a flaky connection; this many means the
// basemap itself is unreachable.
export const TILE_FAILURE_LIMIT = 3;
