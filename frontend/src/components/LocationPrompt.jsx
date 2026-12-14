import { MapPin, X } from "lucide-react";
import LocationInfo from "./LocationInfo";
import { useUserLocation } from "../context/location";

// Asks in our own words before the browser's permission popup appears, because
// once someone blocks the browser prompt we can't show it again.
export default function LocationPrompt() {
  const { showPrompt, answerPrompt } = useUserLocation();
  if (!showPrompt) return null;

  return (
    <div
      role="dialog"
      aria-labelledby="location-prompt-title"
      className="fixed inset-x-4 bottom-4 z-[1000] mx-auto max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl shadow-primary/20 sm:inset-x-auto sm:right-6 sm:bottom-6"
    >
      <button
        type="button"
        onClick={() => answerPrompt(false)}
        aria-label="Close"
        className="absolute right-3 top-3 rounded-full p-1 text-muted hover:bg-background hover:text-text"
      >
        <X className="h-5 w-5" />
      </button>

      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-primary">
        <MapPin className="h-6 w-6" aria-hidden="true" />
      </span>
      <h2 id="location-prompt-title" className="mt-4 text-xl font-bold text-primary">
        Find the gyms closest to you?
      </h2>
      <p className="mt-2 text-sm text-muted">
        Share your location and we'll sort outdoor gyms by distance. It stays on your device and isn't saved.
      </p>
      <LocationInfo className="mt-2" />

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => answerPrompt(true)}
          className="flex-1 rounded-lg bg-primary px-5 py-2.5 font-semibold text-white hover:bg-primary-hover"
        >
          Use my location
        </button>
        <button
          type="button"
          onClick={() => answerPrompt(false)}
          className="rounded-lg px-5 py-2.5 font-semibold text-muted hover:bg-background hover:text-text"
        >
          Not now
        </button>
      </div>
    </div>
  );
}
