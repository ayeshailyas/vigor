import { LoaderCircle, LocateFixed, MapPinOff } from "lucide-react";
import { useUserLocation } from "../context/location";

// Small inline control: shows a "use my location" button, progress, or why it can't be used.
export default function LocationStatus({ className = "" }) {
  const { status, locate } = useUserLocation();

  if (status === "ready") {
    return (
      <span className={`inline-flex items-center gap-1.5 text-sm text-success ${className}`}>
        <LocateFixed className="h-4 w-4" aria-hidden="true" /> Sorted by distance from you
      </span>
    );
  }

  if (status === "locating") {
    return (
      <span role="status" className={`inline-flex items-center gap-1.5 text-sm text-muted ${className}`}>
        <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> Finding your location…
      </span>
    );
  }

  if (status === "denied" || status === "unsupported") {
    return (
      <span className={`inline-flex items-center gap-1.5 text-sm text-muted ${className}`}>
        <MapPinOff className="h-4 w-4" aria-hidden="true" />
        {status === "denied" ? "Location is blocked. Allow it in your browser settings to sort by distance." : "Your browser can't share location."}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={locate}
      className={`inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline ${className}`}
    >
      <LocateFixed className="h-4 w-4" aria-hidden="true" />
      {status === "unavailable" ? "Couldn't find you. Try again" : "Use my location to sort by distance"}
    </button>
  );
}
