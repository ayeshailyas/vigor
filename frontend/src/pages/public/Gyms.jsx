import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { icon } from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapPin, Star } from "lucide-react";

import pinUrl from "leaflet/dist/images/marker-icon.png";
import pinRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";

import Card from "../../components/Card";
import Input from "../../components/Input";
import LocationPrompt from "../../components/LocationPrompt";
import LocationStatus from "../../components/LocationStatus";
import { useUserLocation } from "../../context/location";
import { api } from "../../services/api";
import { formatDistance, sortByDistance } from "../../utils/distance";

const gymIcon = icon({
  iconUrl: pinUrl,
  iconRetinaUrl: pinRetinaUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// The API sends coordinates as numbers, but guard against strings or nulls.
function toNumber(value) {
  return value === null || value === undefined || value === "" ? NaN : Number(value);
}

function normalizeGym(gym) {
  return { ...gym, latitude: toNumber(gym.latitude), longitude: toNumber(gym.longitude) };
}

function hasCoordinates(gym) {
  return (
    Number.isFinite(gym.latitude) &&
    Number.isFinite(gym.longitude) &&
    Math.abs(gym.latitude) <= 90 &&
    Math.abs(gym.longitude) <= 180
  );
}

// Closest first; gyms without coordinates go to the end in their original order.
function sortGymsByDistance(gyms, coords) {
  const located = sortByDistance(gyms.filter(hasCoordinates), coords);
  return [...located, ...gyms.filter((gym) => !hasCoordinates(gym))];
}

function FitResults({ gyms }) {
  const map = useMap();

  useEffect(() => {
    if (gyms.length === 0) return;

    const locations = gyms.map((gym) => [gym.latitude, gym.longitude]);
    map.fitBounds(locations, { padding: [35, 35], maxZoom: 15 });
  }, [gyms, map]);

  return null;
}

export default function Gyms() {
  const [gyms, setGyms] = useState(null);
  const [failed, setFailed] = useState(false);
  const [equipmentTypes, setEquipmentTypes] = useState([]);
  // gym_ids that have the chosen equipment, or null when no equipment filter is set.
  const [equipmentMatches, setEquipmentMatches] = useState(null);
  const [equipmentFailed, setEquipmentFailed] = useState(false);

  const [filters, setFilters] = useSearchParams();
  const search = filters.get("search") ?? "";
  const equipmentId = filters.get("equipment") ?? "";

  const { coords } = useUserLocation();
  const mapRef = useRef(null);
  const mapSectionRef = useRef(null);
  const markers = useRef(new Map());

  // Fetch the gym list and equipment types once when the page opens.
  useEffect(() => {
    const controller = new AbortController();

    async function loadGyms() {
      try {
        const data = await api.get("/api/gyms", { signal: controller.signal });
        if (!Array.isArray(data)) throw new Error("Expected a list of gyms");
        if (!controller.signal.aborted) setGyms(data.map(normalizeGym));
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }

    async function loadEquipmentTypes() {
      try {
        const data = await api.get("/api/equipment-types", { signal: controller.signal });
        if (Array.isArray(data) && !controller.signal.aborted) {
          setEquipmentTypes(data.filter((type) => type.is_active !== false));
        }
      } catch {
        // The equipment filter is optional; the page still works without it.
      }
    }

    loadGyms();
    loadEquipmentTypes();
    return () => controller.abort();
  }, []);

  // Ask the API which gyms have the chosen equipment.
  useEffect(() => {
    if (!equipmentId) return undefined;

    const controller = new AbortController();
    api.get(`/api/gyms?equipment_type_id=${encodeURIComponent(equipmentId)}`, { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setEquipmentFailed(false);
        setEquipmentMatches(new Set((Array.isArray(data) ? data : []).map((gym) => gym.gym_id)));
      })
      .catch(() => {
        if (!controller.signal.aborted) setEquipmentFailed(true);
      });

    return () => {
      controller.abort();
      setEquipmentMatches(null);
    };
  }, [equipmentId]);

  function updateFilter(name, value) {
    const nextFilters = new URLSearchParams(filters);
    if (value) nextFilters.set(name, value);
    else nextFilters.delete(name);
    setFilters(nextFilters, { replace: true });
  }

  const equipmentLoading = Boolean(equipmentId) && equipmentMatches === null && !equipmentFailed;

  const matchingGyms = useMemo(() => {
    const query = search.trim().toLowerCase();
    const matches = (gyms ?? []).filter((gym) => {
      const matchesSearch = `${gym.gym_name} ${gym.address ?? ""}`.toLowerCase().includes(query);
      const matchesEquipment = !equipmentId || !equipmentMatches || equipmentMatches.has(gym.gym_id);
      return matchesSearch && matchesEquipment;
    });
    return coords ? sortGymsByDistance(matches, coords) : matches;
  }, [gyms, search, equipmentId, equipmentMatches, coords]);

  const mappedGyms = useMemo(() => matchingGyms.filter(hasCoordinates), [matchingGyms]);

  function showGym(gym) {
    const marker = markers.current.get(gym.gym_id);
    if (!mapRef.current || !marker) return;

    mapSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    mapRef.current.setView(marker.getLatLng(), 16, { animate: false });
    marker.openPopup();
  }

  if (failed) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-16">
        <h1 className="text-4xl font-bold text-primary">Explore gyms</h1>
        <p className="mt-4 text-danger" role="alert">
          Couldn’t load gyms. Refresh the page to try again.
        </p>
      </section>
    );
  }

  if (gyms === null) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-16">
        <h1 className="text-4xl font-bold text-primary">Explore gyms</h1>
        <p className="mt-4 text-muted" role="status">
          Loading gyms… The first visit can take about a minute.
        </p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-16">
      <LocationPrompt />

      <h1 className="text-4xl font-bold text-primary">Explore gyms</h1>
      <p className="mt-3 text-muted">Find an outdoor gym by name, location, or equipment.</p>

      <div className="mt-6 grid gap-4 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2">
        <Input
          label="Search gyms"
          type="search"
          placeholder="Gym name or address"
          value={search}
          onChange={(event) => updateFilter("search", event.target.value)}
        />
        <label className="flex flex-col gap-2 text-sm font-medium">
          Equipment
          <select
            value={equipmentId}
            onChange={(event) => updateFilter("equipment", event.target.value)}
            disabled={equipmentTypes.length === 0}
            className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-base focus:ring-2 focus:ring-primary disabled:opacity-60"
          >
            <option value="">All equipment</option>
            {equipmentTypes.map((type) => (
              <option key={type.equipment_type_id} value={type.equipment_type_id}>{type.equipment_name}</option>
            ))}
          </select>
          {equipmentFailed && (
            <span className="text-xs font-normal text-danger">Couldn’t apply the equipment filter.</span>
          )}
        </label>
      </div>

      <div className="my-5 flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted">
          {equipmentLoading
            ? "Filtering by equipment…"
            : `${matchingGyms.length} ${matchingGyms.length === 1 ? "gym" : "gyms"} found`}
        </p>
        <LocationStatus />
      </div>

      <div ref={mapSectionRef} className="overflow-hidden rounded-xl border border-border">
        <MapContainer
          ref={mapRef}
          center={[45.5, -73.6]}
          zoom={11}
          style={{ height: "55vh", width: "100%" }}
        >
          <TileLayer
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />

          <FitResults gyms={mappedGyms} />

          {coords && (
            <CircleMarker
              center={[coords.latitude, coords.longitude]}
              radius={8}
              pathOptions={{ color: "#14532D", fillColor: "#22C55E", fillOpacity: 0.9, weight: 3 }}
            >
              <Popup>You are here</Popup>
            </CircleMarker>
          )}

          {mappedGyms.map((gym) => (
            <Marker
              key={gym.gym_id}
              position={[gym.latitude, gym.longitude]}
              icon={gymIcon}
              title={gym.gym_name}
              ref={(marker) => {
                if (marker) markers.current.set(gym.gym_id, marker);
                else markers.current.delete(gym.gym_id);
              }}
            >
              <Popup>
                <strong>{gym.gym_name}</strong>
                <br />
                {gym.address}
                {gym.distance !== undefined && (
                  <>
                    <br />
                    {formatDistance(gym.distance)} away
                  </>
                )}
                <br />
                <Link to={`/gyms/${gym.gym_id}`} state={{ gymSearch: filters.toString(), gym }}>
                  View details
                </Link>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      {matchingGyms.length === 0 && !equipmentLoading ? (
        <Card className="mt-6">
          <p>No gyms match. Try another search or equipment filter.</p>
          <button
            type="button"
            onClick={() => setFilters({}, { replace: true })}
            className="mt-3 font-semibold text-primary underline"
          >
            Clear filters
          </button>
        </Card>
      ) : (
        <ul aria-label="Matching gyms" className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {matchingGyms.map((gym) => (
            <li key={gym.gym_id}>
              <Card className="flex h-full flex-col">
                {gym.distance !== undefined && (
                  <span className="mb-2 self-start rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-primary">
                    {formatDistance(gym.distance)} away
                  </span>
                )}
                <h2 className="text-xl font-bold text-primary">
                  <Link
                    to={`/gyms/${gym.gym_id}`}
                    state={{ gymSearch: filters.toString(), gym }}
                    className="underline-offset-4 hover:underline"
                  >
                    {gym.gym_name}
                  </Link>
                </h2>
                <p className="mt-2 text-muted">{gym.address}</p>
                {gym.accessibility_info && <p className="mt-3 text-sm">{gym.accessibility_info}</p>}

                <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-sm">
                  <span className="flex items-center gap-1">
                    <Star className="h-4 w-4 fill-warning text-warning" aria-hidden="true" />
                    {gym.total_reviews > 0 ? (
                      <>
                        <strong>{Number(gym.average_rating).toFixed(1)}</strong>
                        <span className="text-muted">({gym.total_reviews})</span>
                      </>
                    ) : (
                      <span className="text-muted">No reviews yet</span>
                    )}
                  </span>
                  {hasCoordinates(gym) && (
                    <button
                      type="button"
                      onClick={() => showGym(gym)}
                      className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                    >
                      <MapPin className="h-4 w-4" aria-hidden="true" /> Show on map
                    </button>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
