import { LoaderCircle, LocateFixed, MapPinOff, Ruler } from "lucide-react";
import LocationInfo from "../LocationInfo";
import { useUserLocation } from "../../context/location";

// What to tell people for each location status, and the button that helps, if any.
const help = {
  idle: {
    title: "Distance is off because you haven't shared your location",
    text: "Share it to filter and sort gyms by miles. It stays on your device and isn't saved.",
    button: "Use my location",
  },
  denied: {
    title: "Distance is off because your browser is blocking your location",
    text: "To turn it on, allow location for this site in your browser's settings (usually the icon beside the web address). Then choose Try again.",
    button: "Try again",
  },
  unavailable: {
    title: "Distance is off because we couldn't find your location",
    text: "Check that location is turned on for your device and browser. Then choose Try again.",
    button: "Try again",
  },
  insecure: {
    title: "Distance is off because this page isn't on a secure connection",
    text: "Browsers only share your location with addresses that start with https://. Open Vigor at its https:// address to filter and sort by miles.",
  },
  unsupported: {
    title: "Distance is off because this browser can't share your location",
    text: "Open Vigor in a different browser to filter and sort by miles.",
  },
};

// Explains the distance filter: what it measures, or why it's off and what to do.
// `ignored` means the link asked for a distance we can't apply yet.
export default function DistanceNote({ ignored }) {
  const { coords, status, locate, forget } = useUserLocation();

  if (coords) {
    return (
      <div className="mt-3 flex flex-wrap items-start justify-between gap-x-6 gap-y-2 text-sm text-muted">
        <p className="flex max-w-2xl items-start gap-2">
          <Ruler className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Distances are straight lines, so your trip will be longer. For real travel times, open a gym and choose Get directions.
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <LocationInfo />
          <button type="button" onClick={forget} className="inline-flex items-center gap-1.5 font-semibold text-primary underline-offset-4 hover:underline">
            <MapPinOff className="h-4 w-4" aria-hidden="true" /> Stop using my location
          </button>
        </div>
      </div>
    );
  }

  const { title, text, button } = help[status] ?? {};
  return (
    <div role="status" className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl border border-border bg-green-50 p-4 text-sm">
      {status === "locating" ? (
        <p className="flex items-center gap-2">
          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> Finding your location… If your browser asks, choose Allow.
        </p>
      ) : (
        <div className="flex max-w-2xl items-start gap-3">
          <MapPinOff className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <p className="font-semibold text-primary">{title}</p>
            <p className="mt-1">{text}</p>
            {ignored && <p className="mt-1">Until then, you're seeing gyms at every distance.</p>}
            <LocationInfo className="mt-2" />
          </div>
        </div>
      )}
      {button && (
        <button type="button" onClick={locate} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 font-semibold text-white hover:bg-primary-hover">
          <LocateFixed className="h-4 w-4" aria-hidden="true" /> {button}
        </button>
      )}
    </div>
  );
}
