import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Dumbbell, MapPin, Star, Wrench } from "lucide-react";
import heroImage from "../../assets/hero-outdoor-gym.jpg";
import ErrorMessage from "../../components/ErrorMessage";
import LoadingSpinner from "../../components/LoadingSpinner";
import { api } from "../../services/api";
import { usePageTitle } from "../../utils/usePageTitle";

const steps = [
  {
    icon: MapPin,
    title: "Find a gym near you",
    text: "Share your location to see the closest outdoor gyms on a map. Every one costs $0 to use.",
  },
  {
    icon: Dumbbell,
    title: "Check the equipment",
    text: "See what's installed before you head out, from pull-up bars to parallel bars.",
  },
  {
    icon: Wrench,
    title: "Report what's broken",
    text: "Flag damaged equipment so the city can fix it and the next person can train.",
  },
];

const count = (value, noun) => `${value.toLocaleString()} ${noun}${value === 1 ? "" : "s"}`;

export default function Home() {
  usePageTitle();
  const [totals, setTotals] = useState(null);
  const [favorites, setFavorites] = useState(null);
  const [favoritesFailed, setFavoritesFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    // The page is fine without the numbers.
    api.get("/api/stats", { signal }).then(setTotals, () => {});
    api.get("/api/gyms/favorites", { signal }).then(setFavorites, () => {
      if (!signal.aborted) setFavoritesFailed(true);
    });
    return () => controller.abort();
  }, []);

  const stats = [
    { value: totals?.gyms, label: "outdoor gyms" },
    { value: totals?.municipalities, label: "municipalities" },
    { value: totals?.repairs, label: "repairs made" },
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        <img
          src={heroImage}
          alt="Outdoor gym with a pull-up rig and benches in a sunny neighborhood park"
          className="absolute inset-0 -z-20 h-full w-full -scale-x-100 object-cover object-[50%_60%]"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0B2E19]/95 via-primary/75 via-45% to-primary/70 sm:to-transparent" />

        <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6 lg:py-32">
          <div className="max-w-xl text-white">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-green-100 ring-1 ring-white/20">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              Public outdoor gyms in your city
            </p>

            <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
              Free outdoor fitness,{" "}
              <span className="text-secondary">close to home.</span>
            </h1>

            <p className="mt-5 text-lg text-green-50/90">
              Find public outdoor gyms near you, see what equipment they have, and read reviews from
              people who train there.
            </p>

            <Link
              to="/gyms"
              className="mt-8 inline-flex items-center gap-2 rounded-lg bg-secondary px-6 py-3.5 font-semibold text-[#0B2E19] shadow-lg transition-colors hover:bg-green-400"
            >
              Find your gym <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>

            <dl className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-white/20 pt-6">
              {stats.map((stat) => (
                <div key={stat.label}>
                  <dt className="text-sm text-green-100/80">{stat.label}</dt>
                  <dd className="order-first text-3xl font-bold">{stat.value?.toLocaleString() ?? "—"}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <h2 className="text-3xl font-bold text-primary sm:text-4xl">Your neighborhood is your gym</h2>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, text }, index) => (
            <div key={title} className="rounded-xl border border-border bg-surface p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-green-50 text-primary">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-sm font-semibold text-muted">Step {index + 1}</span>
              </div>
              <h3 className="mt-4 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* This month's favorites */}
      <section className="border-t border-border bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="text-3xl font-bold text-primary sm:text-4xl">This month's favorites</h2>

          {favoritesFailed && <div className="mt-10"><ErrorMessage message="Couldn't load this month's favorites. Refresh the page to try again." /></div>}
          {!favorites && !favoritesFailed && <LoadingSpinner />}
          {favorites?.length === 0 && <p className="mt-10 text-muted">Nobody has checked in yet this month. Yours could be the first.</p>}
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {favorites?.map((gym) => (
              <Link
                key={gym.gym_id}
                to={`/gyms/${gym.gym_id}`}
                state={{ gym }}
                className="group flex flex-col rounded-xl border border-border bg-background p-6 transition hover:-translate-y-1 hover:border-secondary hover:shadow-lg hover:shadow-primary/5"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-semibold group-hover:text-primary">{gym.gym_name}</h3>
                  <span className="shrink-0 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-primary">
                    {count(gym.checkins, "check-in")}
                  </span>
                </div>
                <p className="mt-1 flex items-center gap-1 text-sm text-muted">
                  <MapPin className="h-4 w-4" aria-hidden="true" /> {gym.address}
                </p>

                <div className="mt-6 flex items-center justify-between text-sm">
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
                  <span className="flex items-center gap-1 text-muted">
                    <Dumbbell className="h-4 w-4" aria-hidden="true" />
                    {count(gym.equipment_types, "equipment type")}
                  </span>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-12 text-center">
            <Link
              to="/gyms"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-8 py-3 font-semibold text-white transition-colors hover:bg-primary-hover"
            >
              See all gyms <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* For cities */}
      <section className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-8 px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold text-primary">Do you work for a city or parks department?</h2>
            <p className="mt-3 text-muted">
              Vigor is free for everyone who works out. Cities subscribe to manage their gyms, track
              equipment, and handle repair reports.
            </p>
          </div>
          <Link
            to="/for-cities"
            className="rounded-lg bg-primary px-8 py-3 font-semibold text-white transition-colors hover:bg-primary-hover"
          >
            See Vigor for cities
          </Link>
        </div>
      </section>
    </>
  );
}
