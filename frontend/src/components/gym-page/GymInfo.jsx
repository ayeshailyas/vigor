import { Accessibility, MapPin, Navigation, QrCode } from "lucide-react";
import GymRating from "../gyms/GymRating";
import { directionsUrl, hasCoordinates } from "../../utils/distance";

// The gym's name, address, coordinates, and accessibility details.
export default function GymInfo({ gym }) {
  const located = hasCoordinates(gym);

  return (
    <div className="mt-4 grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
      <div className="min-w-0">
        <h1 className="text-4xl font-bold text-primary wrap-anywhere">{gym.gym_name}</h1>
        <p className="mt-2 text-sm"><GymRating gym={gym} /></p>

        <p className="mt-4 flex items-start gap-2">
          <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" /> {gym.address}
        </p>
        <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1 pl-7 text-sm">
          {[["Latitude", gym.latitude], ["Longitude", gym.longitude]].map(([name, value]) => (
            <div key={name} className="flex gap-1.5">
              <dt className="text-muted">{name}</dt>
              <dd>{located ? Number(value) : "Not listed"}</dd>
            </div>
          ))}
        </dl>
        <a
          href={directionsUrl(gym)} target="_blank" rel="noreferrer"
          className="mt-2 ml-7 inline-flex items-center gap-2 py-1 font-semibold text-primary underline-offset-4 hover:underline"
        >
          <Navigation className="h-4 w-4" aria-hidden="true" /> Get directions
          <span className="sr-only">in Google Maps (opens in a new tab)</span>
        </a>
      </div>

      <div className="min-w-0">
        <section className="rounded-xl border border-border bg-surface p-4">
          <h2 className="flex items-center gap-2 font-bold text-primary">
            <Accessibility className="h-5 w-5" aria-hidden="true" /> Accessibility
          </h2>
          <p className={`mt-1 ${gym.accessibility_info ? "" : "text-muted"}`}>
            {gym.accessibility_info || "No accessibility information has been added yet."}
          </p>
        </section>

        {gym.is_active !== 0 && (
          <p className="mt-4 flex items-center gap-2 text-sm text-muted">
            <QrCode className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            Working out here? Scan the QR code at the gym with your phone's camera to check in.
          </p>
        )}
      </div>
    </div>
  );
}
