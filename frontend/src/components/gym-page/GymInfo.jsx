import { useState } from "react";
import { Accessibility, Dumbbell, MapPin, Navigation, QrCode } from "lucide-react";
import GymRating from "../gyms/GymRating";
import { directionsUrl, hasCoordinates } from "../../utils/distance";

function GymPhoto({ gym }) {
  const [failed, setFailed] = useState(false);
  const shape = "aspect-video w-full rounded-xl border border-border";

  if (gym.image_url && !failed) {
    return <img src={gym.image_url} alt={gym.gym_name} onError={() => setFailed(true)} className={`${shape} object-cover`} />;
  }
  return (
    <div className={`${shape} flex flex-col items-center justify-center gap-2 bg-green-50 text-primary`}>
      <Dumbbell className="h-10 w-10" aria-hidden="true" />
      <p className="text-sm">No photo of this gym yet</p>
    </div>
  );
}

// The gym's photo, name, address, coordinates, and accessibility details.
export default function GymInfo({ gym }) {
  const located = hasCoordinates(gym);

  return (
    <div className="mt-4 grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
      <GymPhoto key={gym.image_url} gym={gym} />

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

        <section className="mt-5 rounded-xl border border-border bg-surface p-4">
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
