import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { gymIcon } from "../../utils/gymIcon";
import { HOME_CITY } from "../../utils/homeCity";

// For a city with nothing on the map yet.
const FALLBACK = { center: [HOME_CITY.latitude, HOME_CITY.longitude], zoom: 10 };

function MapEvents({ position, onPick }) {
  const map = useMap();
  useMapEvents({ click: ({ latlng }) => onPick(latlng.lat, latlng.wrap().lng) });

  // Dialogs open after the map is created, so it has to measure itself again.
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);

  const [latitude, longitude] = position ?? [];
  useEffect(() => {
    if (latitude === undefined) return;
    if (!map.getBounds().contains([latitude, longitude])) map.setView([latitude, longitude], Math.max(map.getZoom(), 14));
  }, [map, latitude, longitude]);

  return null;
}

// Click the map to choose a spot. `position` is [latitude, longitude] or null,
// and `near` is where to start when there's no position yet.
export default function LocationPicker({ position, near, onPick }) {
  const start = position ?? near;

  return (
    <MapContainer
      center={start ?? FALLBACK.center} zoom={start ? 14 : FALLBACK.zoom}
      className="isolate h-56 w-full rounded-lg border border-border"
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <MapEvents position={position} onPick={onPick} />
      {position && <Marker position={position} icon={gymIcon} />}
    </MapContainer>
  );
}
