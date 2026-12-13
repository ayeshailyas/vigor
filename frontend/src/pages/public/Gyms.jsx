import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { icon } from "leaflet";
import "leaflet/dist/leaflet.css";

import pinUrl from "leaflet/dist/images/marker-icon.png";
import pinRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";
import { api } from "../../services/api";

const gymIcon = icon({
  iconUrl: pinUrl,
  iconRetinaUrl: pinRetinaUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function hasCoordinates(gym) {
  return (
    Number.isFinite(gym.latitude) &&
    Number.isFinite(gym.longitude) &&
    Math.abs(gym.latitude) <= 90 &&
    Math.abs(gym.longitude) <= 180
  );
}

function FitResults({ gyms }) {
  const map = useMap();

  useEffect(() => {
    if (gyms.length === 0) return;

    const locations = gyms.map(gym => [gym.latitude, gym.longitude]);
    map.fitBounds(locations, { padding: [35, 35], maxZoom: 15 });
  }, [gyms, map]);

  return null;
}

export default function Gyms() {
  const [gyms, setGyms] = useState(null);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const mapRef = useRef(null);
  const markers = useRef(new Map());

  // Fetch the gym list once when the page opens.
  useEffect(() => {
    const controller = new AbortController();

    async function loadGyms() {
      try {
        const data = await api.get("/api/gyms", {
          signal: controller.signal,
        });

        if (!Array.isArray(data)) {
          throw new Error("Expected a list of gyms");
        }

        if (!controller.signal.aborted) setGyms(data);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }

    loadGyms();
    return () => controller.abort();
  }, []);

  const matchingGyms = useMemo(() => {
    const query = search.trim().toLowerCase();

    return (gyms ?? []).filter(gym =>
      gym.gym_name.toLowerCase().includes(query) ||
      gym.address.toLowerCase().includes(query)
    );
  }, [gyms, search]);

  const mappedGyms = useMemo(
    () => matchingGyms.filter(hasCoordinates),
    [matchingGyms]
  );

  function showGym(gym) {
    const marker = markers.current.get(gym.gym_id);
    if (!mapRef.current || !marker) return;

    mapRef.current.setView(marker.getLatLng(), 16, { animate: false });
    marker.openPopup();
  }

  if (failed) {
    return (
      <p className="p-6" role="alert">
        Couldn’t load gyms. Refresh the page to try again.
      </p>
    );
  }

  if (gyms === null) {
    return (
      <p className="p-6" role="status">
        Loading gyms… The first visit can take about a minute.
      </p>
    );
  }

  return (
    <section className="mx-auto max-w-6xl p-6">
      <h1 className="mb-5 text-3xl font-bold">Explore Gyms</h1>

      <label htmlFor="gym-search" className="mb-2 block font-semibold">
        Search by gym name or address
      </label>
      <input
        id="gym-search"
        type="search"
        value={search}
        onChange={event => setSearch(event.target.value)}
        placeholder="Try Riverside or Cedar Hollow"
        className="w-full max-w-md rounded-lg border bg-white px-3 py-2"
      />

      <p className="my-3" role="status">
        {matchingGyms.length === 0
          ? "No gyms found."
          : `${matchingGyms.length} ${matchingGyms.length === 1 ? "gym" : "gyms"} found.`}
      </p>

      <MapContainer
        ref={mapRef}
        center={[45.5, -73.6]}
        zoom={11}
        style={{ height: "55vh", width: "100%" }}
        className="rounded-lg"
      >
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />

        <FitResults gyms={mappedGyms} />

        {mappedGyms.map(gym => (
          <Marker
            key={gym.gym_id}
            position={[gym.latitude, gym.longitude]}
            icon={gymIcon}
            title={gym.gym_name}
            ref={marker => {
              if (marker) {
                markers.current.set(gym.gym_id, marker);
              } else {
                markers.current.delete(gym.gym_id);
              }
            }}
          >
            <Popup>
              <strong>{gym.gym_name}</strong>
              <br />
              {gym.address}
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      <ul aria-label="Matching gyms" className="mt-4 space-y-2">
        {matchingGyms.map(gym => (
          <li key={gym.gym_id}>
            {hasCoordinates(gym) ? (
              <button
                type="button"
                onClick={() => showGym(gym)}
                className="cursor-pointer font-semibold text-green-800 underline"
              >
                {gym.gym_name}
              </button>
            ) : (
              <strong>{gym.gym_name}</strong>
            )}
            {" — "}{gym.address}
          </li>
        ))}
      </ul>
    </section>
  );
}