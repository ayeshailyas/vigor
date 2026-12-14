import { memo, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Circle, CircleMarker, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { divIcon } from "leaflet";
import { LocateFixed, MapPinOff, Maximize2, Minimize2, Scan } from "lucide-react";
import "leaflet/dist/leaflet.css";
import "./GymMap.css";
import GymClusters from "./GymClusters";
import GymRating from "./GymRating";
import { useUserLocation } from "../../context/location";
import { formatDistance } from "../../utils/distance";
import { getMapView, savePlace } from "../../utils/explorePlace";
import { boundsOfAll, milesToMeters, nearMeBounds, startingBounds } from "../../utils/mapViews";

// A green pin with a dumbbell.
const gymIcon = divIcon({
  className: "gym-pin",
  html: `<svg width="36" height="46" viewBox="0 0 36 46" aria-hidden="true">
    <path d="M18 45C18 45 34 28.5 34 17.5a16 16 0 1 0-32 0C2 28.5 18 45 18 45Z" fill="#14532D" stroke="#fff" stroke-width="2"/>
    <path d="M13.5 17.5h9M11.5 12.5v10M24.5 12.5v10M8.5 15v5M27.5 15v5" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`,
  iconSize: [36, 46],
  iconAnchor: [18, 45],
  popupAnchor: [0, -42],
});

const fitOptions = { padding: [45, 45], maxZoom: 15 };
const zoomKey = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";
const isTouchFirst = () => window.matchMedia("(pointer: coarse)").matches;

// Decides when the map moves by itself. Once someone has moved the map it's
// theirs, so filters change the pins but not the position. It moves only:
// - when it first opens
// - when a distance starts to apply, to fit its circle
// - when the location arrives, if they haven't moved the map yet
// `onView` gets the visible bounds after every move.
function MapView({ gyms, allGyms, coords, within, onView }) {
  const map = useMap();
  const placed = useRef(false);

  useMapEvents({
    moveend: () => {
      const last = getMapView();
      const center = map.getCenter();
      const zoom = map.getZoom();
      // Resizing the map also ends up here, but leaves the center where it was.
      const moved = Boolean(last) && (
        last.moved || zoom !== last.zoom || map.project(center, zoom).distanceTo(map.project(last.center, zoom)) > 2
      );
      savePlace({ map: { ...last, center, zoom, moved } });
      onView(map.getBounds());
    },
  });

  useEffect(() => {
    const last = getMapView();
    const opening = !last;
    const distanceApplied = within && within !== last?.within;
    const locationArrived = coords && !last?.located && !last?.moved;

    if (opening || distanceApplied || locationArrived) {
      // Not animated, because Leaflet ignores a new view while it's still zooming to the last one.
      map.fitBounds(startingBounds(gyms.length > 0 ? gyms : allGyms, coords, within), { ...fitOptions, animate: false });
      savePlace({ map: { center: map.getCenter(), zoom: map.getZoom(), moved: false } });
    } else if (!placed.current) {
      map.setView(last.center, last.zoom, { animate: false });
      savePlace({ map: last });
    }
    placed.current = true;
    savePlace({ map: { ...getMapView(), within, located: Boolean(coords) } });
  }, [gyms, allGyms, coords, within, map]);

  // Leaflet 1.x throws if the map is removed in the middle of a zoom, so end it first.
  useEffect(() => () => {
    map._animatingZoom = false;
  }, [map]);

  return null;
}

function MapButton({ icon: Icon, children, ...props }) {
  return (
    <button
      type="button" {...props}
      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-sm font-semibold text-primary shadow-md enabled:hover:bg-green-50 disabled:cursor-not-allowed disabled:border-dashed disabled:border-gray-400 disabled:bg-gray-200 disabled:text-gray-600 disabled:shadow-none"
    >
      <Icon className="h-4 w-4" aria-hidden="true" /> {children}
    </button>
  );
}

// A gym's pin. Choosing it opens a small preview, which links to the gym's page.
// Opening a preview can move the map, and rendering its pin again moves it again. So
// pins skip renders caused by the map moving, or that would repeat forever.
const GymPin = memo(function GymPin({ gym, linkTo }) {
  const { latitude, longitude } = gym;
  // A new array would count as the pin moving, even with the same numbers.
  const position = useMemo(() => [latitude, longitude], [latitude, longitude]);

  return (
    <Marker position={position} icon={gymIcon} title={gym.gym_name} alt={gym.gym_name}>
      <Popup minWidth={200} autoPanPaddingTopLeft={[10, 64]}>
        <Link {...linkTo(gym)} className="block font-sans text-sm text-text!">
          <span className="block text-base font-semibold text-primary">{gym.gym_name}</span>
          <span className="mt-1 block text-muted">{gym.address}</span>
          <span className="mt-2 flex items-center justify-between gap-3">
            <GymRating gym={gym} />
            {gym.distance !== undefined && <span>{formatDistance(gym.distance)} away</span>}
          </span>
          <span className="mt-3 block font-semibold text-primary underline">View details</span>
        </Link>
      </Popup>
    </Marker>
  );
});

// Shows `gyms`, the filtered results, out of `allGyms`. Every gym needs
// coordinates, and `allGyms` can't be empty. `within` is the distance filter in miles.
// `linkTo` has to stay the same function between renders.
export default function GymMap({ gyms, allGyms, within, linkTo }) {
  const { coords } = useUserLocation();
  const [map, setMap] = useState(null);
  const [bounds, setBounds] = useState(null);
  const [fullScreen, setFullScreen] = useState(false);
  const [scrollHint, setScrollHint] = useState("");
  const hintTimer = useRef(null);

  useEffect(() => () => clearTimeout(hintTimer.current), []);

  // The map has to measure itself again when its box changes size.
  useEffect(() => {
    map?.invalidateSize({ animate: false });
    if (!fullScreen) return undefined;

    function exitOnEscape(event) {
      if (event.key === "Escape" && !event.defaultPrevented) setFullScreen(false);
    }
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", exitOnEscape);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", exitOnEscape);
    };
  }, [fullScreen, map]);

  // Inside the page, one finger scrolls the page and two move the map. In full
  // screen there's nothing to scroll, so one finger moves the map.
  useEffect(() => {
    if (!map) return;
    if (isTouchFirst() && !fullScreen) map.dragging.disable();
    else map.dragging.enable();
  }, [map, fullScreen]);

  // Some laptops have both a mouse and a touchscreen.
  function matchPointer(event) {
    if (!map || fullScreen) return;
    if (event.pointerType === "touch") map.dragging.disable();
    else map.dragging.enable();
  }

  function showHint(text) {
    setScrollHint(text);
    clearTimeout(hintTimer.current);
    hintTimer.current = setTimeout(() => setScrollHint(""), 1500);
  }

  function handleWheel(event) {
    // Pinching a trackpad also arrives as a wheel event with ctrlKey.
    if (fullScreen || event.ctrlKey || event.metaKey) return;
    event.stopPropagation(); // Leaflet never sees it, so the page scrolls as usual.
    showHint(`Hold ${zoomKey} and scroll to zoom the map`);
  }

  function handleTouchMove(event) {
    if (fullScreen || event.touches.length !== 1 || event.target.closest("button, a")) return;
    showHint("Use two fingers to move the map");
  }

  const showAll = () => map.fitBounds(boundsOfAll(gyms), fitOptions);
  const outOfView = bounds !== null && gyms.length > 0 && !gyms.some((gym) => bounds.contains([gym.latitude, gym.longitude]));
  const message = scrollHint
    || (gyms.length === 0 && "No matching gyms to show on the map.")
    || (outOfView && "No matching gyms in this part of the map.");

  return (
    // Keeps the map's space on the page while it's full screen.
    <div className="h-[65vh] min-h-80">
      {/* `isolate` keeps Leaflet's controls under the site's own popups. */}
      <div
        role="region" aria-label="Map of gyms"
        onWheelCapture={handleWheel} onTouchMove={handleTouchMove} onPointerDownCapture={matchPointer}
        className={`gym-map isolate overflow-hidden bg-surface ${
          fullScreen ? "fixed inset-0 z-[900]" : "relative h-full rounded-xl border border-border shadow-sm"
        }`}
      >
        <MapContainer ref={setMap} bounds={startingBounds(gyms.length > 0 ? gyms : allGyms, coords, within)} boundsOptions={fitOptions} className="h-full w-full">
          <TileLayer
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          <MapView gyms={gyms} allGyms={allGyms} coords={coords} within={within} onView={setBounds} />

          {coords && within && (
            <Circle
              center={[coords.latitude, coords.longitude]} radius={milesToMeters(within)} interactive={false}
              pathOptions={{ color: "#166534", weight: 2, dashArray: "6 6", fillColor: "#22C55E", fillOpacity: 0.08 }}
            />
          )}
          {coords && (
            <CircleMarker
              center={[coords.latitude, coords.longitude]}
              radius={8}
              pathOptions={{ color: "#fff", fillColor: "#2563EB", fillOpacity: 1, weight: 3 }}
            >
              <Popup>You are here</Popup>
            </CircleMarker>
          )}

          <GymClusters>
            {gyms.map((gym) => <GymPin key={gym.gym_id} gym={gym} linkTo={linkTo} />)}
          </GymClusters>
        </MapContainer>

        <div className="absolute right-2.5 top-2.5 z-[1000] flex gap-1.5">
          <MapButton
            icon={coords ? LocateFixed : MapPinOff} disabled={!coords}
            onClick={() => map.fitBounds(nearMeBounds(gyms, coords), fitOptions)}
            title={coords ? "Show the gyms closest to you" : "Turn on your location to use this"}
          >
            Near me
          </MapButton>
          <MapButton icon={Scan} onClick={showAll} disabled={gyms.length === 0} title="Show every matching gym">Show all</MapButton>
          <MapButton
            icon={fullScreen ? Minimize2 : Maximize2} onClick={() => setFullScreen(!fullScreen)}
            aria-label={fullScreen ? "Exit full screen" : "Full screen"} title={fullScreen ? "Exit full screen (Esc)" : "Full screen"}
          />
        </div>

        <div className={`pointer-events-none absolute inset-x-4 bottom-10 z-[1000] mx-auto flex w-fit max-w-md flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-lg bg-text/85 px-4 py-2 text-center text-sm font-medium text-white ${message ? "" : "hidden"}`}>
          <p role="status">{message}</p>
          {outOfView && !scrollHint && (
            <button type="button" onClick={showAll} className="pointer-events-auto font-semibold underline underline-offset-4">Show them</button>
          )}
        </div>
      </div>
    </div>
  );
}
