import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Dumbbell, MapPin, Search, Star, Wrench } from "lucide-react";
import heroImage from "../../assets/hero-outdoor-gym.jpg";
import { mockEquipmentTypes } from "../../data/mockEquipmentTypes";
import { mockGyms } from "../../data/mockGyms";
import { mockInventory } from "../../data/mockInventory";
import { mockReviews } from "../../data/mockReviews";
import LocationInfo from "../../components/LocationInfo";
import LocationPrompt from "../../components/LocationPrompt";
import LocationStatus from "../../components/LocationStatus";
import { useAuth } from "../../context/auth";
import { loginState } from "../../utils/authRedirect";
import { useUserLocation } from "../../context/location";
import { formatDistance, sortByDistance } from "../../utils/distance";

const steps = [
  {
    icon: MapPin,
    title: "Find a gym near you",
    text: "Search outdoor gyms by name, then narrow them by equipment, rating, or distance.",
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

function averageRating(gymId) {
  const gymReviews = mockReviews.filter((review) => review.gym_id === gymId);
  if (gymReviews.length === 0) return null;
  const total = gymReviews.reduce((sum, review) => sum + review.rating, 0);
  return { average: total / gymReviews.length, count: gymReviews.length };
}

export default function Home() {
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  const { coords } = useUserLocation();
  const { user } = useAuth();
  const location = useLocation();
  const featuredGyms = coords ? sortByDistance(mockGyms, coords) : mockGyms;

  function handleSearch(event) {
    event.preventDefault();
    const query = search.trim();
    navigate(query ? `/gyms?search=${encodeURIComponent(query)}` : "/gyms");
  }

  const stats = [
    { value: mockGyms.length, label: "outdoor gyms" },
    { value: mockEquipmentTypes.length, label: "equipment types" },
    { value: "$0", label: "to work out" },
  ];

  return (
    <>
      <LocationPrompt />

      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        <img
          src={heroImage}
          alt="Outdoor gym with a pull-up rig and benches in a sunny neighborhood park"
          className="absolute inset-0 -z-20 h-full w-full -scale-x-100 object-cover object-[50%_60%]"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0B2E19]/95 via-primary/75 via-45% to-transparent" />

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
              Vigor helps you find the public workout spots in your neighborhood, see what equipment
              they have, and keep them in good shape for everyone.
            </p>

            <form onSubmit={handleSearch} className="mt-8 flex flex-col gap-3 sm:flex-row">
              <label className="relative flex-1">
                <span className="sr-only">Search gyms</span>
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by gym name"
                  className="w-full rounded-lg bg-white py-3.5 pl-12 pr-4 text-text shadow-lg outline-none focus:ring-2 focus:ring-secondary"
                />
              </label>
              <button
                type="submit"
                className="rounded-lg bg-secondary px-6 py-3.5 font-semibold text-[#0B2E19] shadow-lg transition-colors hover:bg-green-400"
              >
                Find gyms
              </button>
            </form>

            <dl className="mt-10 grid max-w-md grid-cols-3 gap-6 border-t border-white/20 pt-6">
              {stats.map((stat) => (
                <div key={stat.label}>
                  <dt className="text-sm text-green-100/80">{stat.label}</dt>
                  <dd className="order-first text-3xl font-bold">{stat.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <p className="text-sm font-semibold uppercase tracking-wider text-success">How it works</p>
        <h2 className="mt-2 text-3xl font-bold text-primary sm:text-4xl">Your neighborhood is your gym</h2>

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

      {/* Featured gyms */}
      <section className="border-t border-border bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-success">Near you</p>
              <h2 className="mt-2 text-3xl font-bold text-primary sm:text-4xl">
                {coords ? "Closest outdoor gyms" : "Popular outdoor gyms"}
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                <LocationStatus />
                <LocationInfo />
              </div>
            </div>
            <Link to="/gyms" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
              See all gyms <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {featuredGyms.map((gym) => {
              const rating = averageRating(gym.gym_id);
              const equipmentCount = mockInventory.filter((item) => item.gym_id === gym.gym_id).length;

              return (
                <Link
                  key={gym.gym_id}
                  to={`/gyms/${gym.gym_id}`}
                  className="group flex flex-col rounded-xl border border-border bg-background p-6 transition hover:-translate-y-1 hover:border-secondary hover:shadow-lg hover:shadow-primary/5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-lg font-semibold group-hover:text-primary">{gym.gym_name}</h3>
                    {gym.distance !== undefined && (
                      <span className="shrink-0 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-primary">
                        {formatDistance(gym.distance)}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 flex items-center gap-1 text-sm text-muted">
                    <MapPin className="h-4 w-4" aria-hidden="true" /> {gym.address}
                  </p>

                  <div className="mt-6 flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1">
                      <Star className="h-4 w-4 fill-warning text-warning" aria-hidden="true" />
                      {rating ? (
                        <>
                          <strong>{rating.average.toFixed(1)}</strong>
                          <span className="text-muted">({rating.count})</span>
                        </>
                      ) : (
                        <span className="text-muted">No reviews yet</span>
                      )}
                    </span>
                    <span className="flex items-center gap-1 text-muted">
                      <Dumbbell className="h-4 w-4" aria-hidden="true" />
                      {equipmentCount} equipment {equipmentCount === 1 ? "type" : "types"}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>

          {!user && (
            <div className="mt-12 text-center">
              <Link
                to="/login"
                state={loginState(location)}
                className="inline-block rounded-lg border border-primary px-8 py-3 font-semibold text-primary transition-colors hover:bg-green-50"
              >
                Log in
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* For cities */}
      <section className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-8 px-4 py-16 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-wider text-success">For cities</p>
            <h2 className="mt-2 text-3xl font-bold text-primary">Do you work for a city or parks department?</h2>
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
