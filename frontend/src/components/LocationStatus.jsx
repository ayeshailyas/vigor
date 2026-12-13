import { LoaderCircle, LocateFixed, MapPinOff } from "lucide-react";
import { useUserLocation } from "../context/location";

// Why location can't be used, when choosing the button again wouldn't help.
const reasons = {
  denied: "Location is blocked. Allow it in your browser settings to sort by distance.",
  insecure: "Your browser only shares location with https:// addresses.",
  unsupported: "Your browser can't share location.",
};

// Small inline control: shows a "use my location" button, progress, or why it can't be used.
export default function LocationStatus({ className = "" }) {
  const { status, locate, forget } = useUserLocation();

  if (status === "ready") {
    return (
      <span className={`inline-flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-success ${className}`}>
        <LocateFixed className="h-4 w-4" aria-hidden="true" /> Sorted by distance from you
        <button type="button" onClick={forget} className="ml-2 font-semibold text-primary hover:underline">Stop using my location</button>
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

  if (status in reasons) {
    return (
      <span className={`inline-flex items-center gap-1.5 text-sm text-muted ${className}`}>
        <MapPinOff className="h-4 w-4" aria-hidden="true" />
        {reasons[status]}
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
