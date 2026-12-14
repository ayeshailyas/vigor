import { Accessibility, MapPin, Navigation, QrCode } from "lucide-react";
import Card from "../Card";
import GymRating from "../gyms/GymRating";
import { directionsUrl, hasCoordinates } from "../../utils/distance";

function Detail({ icon: Icon, title, children }) {
  return (
    <section className="min-w-0">
      <h2 className="flex items-center gap-2 font-bold text-primary">
        <Icon className="h-5 w-5 shrink-0" aria-hidden="true" /> {title}
      </h2>
      <div className="mt-1.5 text-sm wrap-anywhere">{children}</div>
    </section>
  );
}

// The gym's name, rating, directions, location, and accessibility details.
export default function GymInfo({ gym }) {
  const located = hasCoordinates(gym);
  const open = gym.is_active !== 0;

  return (
    <Card className="mt-4 min-w-0">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold text-primary wrap-anywhere sm:text-4xl">{gym.gym_name}</h1>
          <p className="mt-2 text-sm"><GymRating gym={gym} /></p>
        </div>
        <a
          href={directionsUrl(gym)} target="_blank" rel="noreferrer"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 font-medium text-white transition-colors hover:bg-primary-hover"
        >
          <Navigation className="h-4 w-4" aria-hidden="true" /> Get directions
          <span className="sr-only">in Google Maps (opens in a new tab)</span>
        </a>
      </div>

      <div className={`mt-6 grid gap-6 border-t border-border pt-6 sm:grid-cols-2 ${open ? "lg:grid-cols-3" : ""}`}>
        <Detail icon={MapPin} title="Location">
          <p>{gym.address}</p>
          <dl className="mt-1 flex flex-wrap gap-x-4 text-muted">
            {[["Latitude", gym.latitude], ["Longitude", gym.longitude]].map(([name, value]) => (
              <div key={name} className="flex gap-1.5">
                <dt>{name}</dt>
                <dd>{located ? Number(value) : "Not listed"}</dd>
              </div>
            ))}
          </dl>
        </Detail>

        <Detail icon={Accessibility} title="Accessibility">
          <p className={gym.accessibility_info ? "" : "text-muted"}>
            {gym.accessibility_info || "No accessibility information has been added yet."}
          </p>
        </Detail>

        {open && (
          <Detail icon={QrCode} title="Check in">
            <p>Scan the QR code at the gym with your phone's camera.</p>
          </Detail>
        )}
      </div>
    </Card>
  );
}
