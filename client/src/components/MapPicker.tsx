import { useEffect, useState } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Default center: Dourados city center (from env, falls back to known coords).
const DEFAULT_LAT = Number(import.meta.env.VITE_MAP_CENTER_LAT ?? "-22.2211");
const DEFAULT_LNG = Number(import.meta.env.VITE_MAP_CENTER_LNG ?? "-54.8056");

// Fix for marker icons when bundling Leaflet with Vite.
const markerIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

export type MapPin = { lat: number; lng: number };

type MapPickerProps = {
  value: MapPin | null;
  onChange: (pin: MapPin) => void;
};

// Registers click events on the map and reports the chosen pin upward.
function ClickHandler({ onPick }: { onPick: (pin: MapPin) => void }) {
  useMapEvents({
    click(event) {
      onPick({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });
  return null;
}

// Pans the map when the pin changes from outside (e.g. geolocation button).
function Recenter({ pin }: { pin: MapPin | null }) {
  const map = useMap();
  useEffect(() => {
    if (pin) {
      map.setView([pin.lat, pin.lng], map.getZoom(), { animate: true });
    }
  }, [pin, map]);
  return null;
}

export function MapPicker({ value, onChange }: MapPickerProps) {
  const [geoError, setGeoError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const center: [number, number] = value
    ? [value.lat, value.lng]
    : [DEFAULT_LAT, DEFAULT_LNG];

  function useMyLocation() {
    if (!navigator.geolocation) {
      setGeoError("Seu navegador não suporta localização.");
      return;
    }
    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        onChange({ lat: position.coords.latitude, lng: position.coords.longitude });
      },
      () => {
        setLocating(false);
        setGeoError("Não foi possível acessar sua localização. Toque no mapa para marcar.");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-neutral-700">
          Localização no mapa {value ? "" : "*"}
        </span>
        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          className="rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium text-neutral-700 active:bg-neutral-100 disabled:opacity-60"
        >
          {locating ? "Localizando…" : "Usar minha localização"}
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-neutral-300">
        <MapContainer
          id="report-map"
          center={center}
          zoom={value ? 16 : 13}
          className="h-64 w-full"
          scrollWheelZoom={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onPick={onChange} />
          <Recenter pin={value} />
          {value && <Marker position={[value.lat, value.lng]} icon={markerIcon} />}
        </MapContainer>
      </div>

      <p className="mt-1.5 text-sm text-neutral-600" role="status">
        {value
          ? `Pin marcado: ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}`
          : "Toque no mapa para marcar o ponto exato do problema."}
      </p>
      {geoError && (
        <p className="mt-1 text-sm text-red-600" role="alert">
          {geoError}
        </p>
      )}
    </div>
  );
}
