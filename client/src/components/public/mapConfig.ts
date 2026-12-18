import L from "leaflet";
import type { PublicReportStatus, Severity } from "../../services/reports.ts";

// Default center: Dourados city center (from env, falls back to known coords).
export const DEFAULT_LAT = Number(import.meta.env.VITE_MAP_CENTER_LAT ?? "-22.2211");
export const DEFAULT_LNG = Number(import.meta.env.VITE_MAP_CENTER_LNG ?? "-54.8056");

export const TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
export const TILE_ATTRIBUTION = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

// A single failed tile is normal on a flaky connection; this many means the
// basemap itself is unreachable.
export const TILE_FAILURE_LIMIT = 3;

// Teardrop body (32x42 viewBox, tip at the bottom) shared by every pin.
const PIN_BODY = `<path class="map-pin__body" d="M16 1.5C7.99 1.5 1.5 7.99 1.5 16c0 9.8 14.5 24.5 14.5 24.5S30.5 25.8 30.5 16C30.5 7.99 24.01 1.5 16 1.5Z"/>`;

// Status glyphs: exclamation for open reports, check for resolved ones. Colour
// alone never carries meaning: the glyph differs in shape too.
const PIN_GLYPH_OPEN = `<g class="map-pin__glyph" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M16 10.2v8.6"/><circle cx="16" cy="23" r="2" fill="currentColor" stroke="none"/></g>`;
const PIN_GLYPH_RESOLVED = `<path class="map-pin__glyph" d="M10.6 16.3l3.8 3.8 7.4-7.6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;

// Colour always encodes severity (lev / moderado / grave), as the README
// specifies. Status is carried by the glyph (! open / check resolved) and the
// outline style (solid for open, dashed for resolved), never by colour alone.
function pinHtml(severity: Severity, status: PublicReportStatus): string {
  const classes = `map-pin map-pin--${status} map-pin--${severity}`;
  const glyph = status === "open" ? PIN_GLYPH_OPEN : PIN_GLYPH_RESOLVED;
  return `<svg class="${classes}" viewBox="0 0 32 42" width="32" height="42" aria-hidden="true" focusable="false">${PIN_BODY}${glyph}</svg>`;
}

// Only six combinations exist, so the DivIcon instances are created once.
const pinCache = new Map<string, L.DivIcon>();

export function createReportPinIcon(
  severity: Severity,
  status: PublicReportStatus,
): L.DivIcon {
  const key = `${status}-${severity}`;
  const cached = pinCache.get(key);
  if (cached) return cached;

  const icon = L.divIcon({
    className: "map-pin-anchor",
    html: pinHtml(severity, status),
    iconSize: [32, 42],
    iconAnchor: [16, 42],
    popupAnchor: [0, -38],
  });
  pinCache.set(key, icon);
  return icon;
}
