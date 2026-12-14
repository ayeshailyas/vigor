import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigationType, useSearchParams } from "react-router-dom";
import { ArrowDown, ArrowUp, List, Map as MapIcon } from "lucide-react";

import Card from "../../components/Card";
import LocationPrompt from "../../components/LocationPrompt";
import Select from "../../components/dashboard/Select";
import ActiveFilters from "../../components/gyms/ActiveFilters";
import DistanceNote from "../../components/gyms/DistanceNote";
import GymFilters from "../../components/gyms/GymFilters";
import GymList from "../../components/gyms/GymList";
import GymMap from "../../components/gyms/GymMap";
import { useUserLocation } from "../../context/location";
import { api } from "../../services/api";
import { distanceInMiles, hasCoordinates } from "../../utils/distance";
import { getPlace, resetPlace, savePlace } from "../../utils/explorePlace";
import { DISTANCES, RATINGS, distanceLabel, ratingLabel } from "../../utils/gymFilters";
import { usePageTitle } from "../../utils/usePageTitle";

const FILTERS = ["search", "equipment", "rating", "within"];
const views = [
  { id: "map", label: "Map", icon: MapIcon },
  { id: "list", label: "List", icon: List },
];

const byName = (a, b) => a.gym_name.localeCompare(b.gym_name);

// `compare` sorts in ascending order. Gyms `has` rejects go last in both directions.
const sorts = {
  distance: {
    compare: (a, b) => a.distance - b.distance,
    has: (gym) => gym.distance !== undefined, ascending: true, labels: ["Closest first", "Farthest first"],
  },
  rating: {
    // More reviews win a tie.
    compare: (a, b) => Number(a.average_rating) - Number(b.average_rating) || a.total_reviews - b.total_reviews,
    has: (gym) => gym.total_reviews > 0, ascending: false, labels: ["Lowest first", "Highest first"],
  },
};

function sorter(sort, ascending) {
  const { compare, has } = sorts[sort];
  return (a, b) => (
    Number(has(b)) - Number(has(a)) || (has(a) ? (ascending ? compare(a, b) : compare(b, a)) : 0) || byName(a, b)
  );
}

function Page({ children }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:py-16">
      <h1 className="text-4xl font-bold text-primary">Explore gyms</h1>
      {children}
    </section>
  );
}

function ExploreGyms({ visit }) {
  const [gyms, setGyms] = useState(null);
  const [failed, setFailed] = useState(false);
  const [equipmentTypes, setEquipmentTypes] = useState([]);
  // For each equipment type chosen so far, the gym_ids that have it, or null if the request failed.
  const [equipmentMatches, setEquipmentMatches] = useState({});
  const { coords } = useUserLocation();

  // The view, filters, and sort live in the URL, so the back button and shared
  // links keep them. Choices that aren't offered are ignored.
  const [params, setParams] = useSearchParams();
  const search = params.get("search") ?? "";
  const equipmentParam = params.get("equipment") ?? "";
  const equipment = useMemo(() => [...new Set(equipmentParam.split(",").filter((id) => /^\d+$/.test(id)))], [equipmentParam]);
  const rating = RATINGS.includes(params.get("rating")) ? params.get("rating") : "";
  const within = DISTANCES.includes(params.get("within")) ? params.get("within") : "";
  const view = params.get("view") === "list" ? "list" : "map";
  // Distance is the default, but it needs a location. Until we have one, sort by rating.
  const sort = params.get("sort") === "rating" || !coords ? "rating" : "distance";
  // `order=reverse` flips the usual direction: closest or highest rated first. It
  // belongs to the sort named beside it, so it can't carry over to the other one.
  const reversed = params.get("order") === "reverse" && params.get("sort") === sort;
  const ascending = sorts[sort].ascending !== reversed;

  // Fetch the gym list and equipment types once when the page opens.
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    api.get("/api/gyms", { signal }).then(setGyms, () => {
      if (!signal.aborted) setFailed(true);
    });
    // The equipment filter is optional; the page still works without it.
    api.get("/api/equipment-types", { signal }).then(
      (types) => setEquipmentTypes(types.filter((type) => type.is_active)),
      () => {},
    );
    return () => controller.abort();
  }, []);

  // Ask the API which gyms have each chosen type of equipment.
  useEffect(() => {
    const controller = new AbortController();
    const save = (id, matches) => setEquipmentMatches((current) => ({ ...current, [id]: matches }));
    equipment.forEach((id) => {
      api.get(`/api/gyms?equipment_type_id=${id}`, { signal: controller.signal }).then(
        (matches) => save(id, new Set(matches.map((gym) => gym.gym_id))),
        () => {
          if (!controller.signal.aborted) save(id, null);
        },
      );
    });
    return () => controller.abort();
  }, [equipment]);

  const equipmentLoading = equipment.some((id) => equipmentMatches[id] === undefined);
  const equipmentFailed = equipment.some((id) => equipmentMatches[id] === null);
  const ready = gyms !== null && !equipmentLoading;

  // Coming back from a gym, by its link or the back button, returns people to
  // where they were. Opening the page any other way starts at the top.
  const query = params.toString();
  const isReturning = useNavigationType() === "POP";
  const { state } = useLocation();
  const [savedPlace] = useState(() => (isReturning || state?.returning ? getPlace(query) : null));

  useLayoutEffect(() => {
    if (!savedPlace) resetPlace();
  }, [savedPlace]);
  const restored = useRef(false);

  useLayoutEffect(() => {
    const saveScroll = () => savePlace({ query, scrollY: window.scrollY });
    saveScroll();
    window.addEventListener("scroll", saveScroll, { passive: true });
    return () => window.removeEventListener("scroll", saveScroll);
  }, [query]);

  useEffect(() => {
    if (!ready || restored.current) return;
    restored.current = true;
    window.scrollTo(0, savedPlace?.scrollY ?? 0);
  }, [ready, savedPlace]);

  // The map opens on the results, so it waits for the first full set of them.
  const [opened, setOpened] = useState(false);
  if (ready && !opened) setOpened(true);

  // Sets each named parameter, or removes it when the value is empty.
  function updateParams(changes, fromFilters = true) {
    // `params` can lag behind quick changes, so start from the address bar.
    const next = new URLSearchParams(window.location.search);
    Object.entries(changes).forEach(([name, value]) => (value ? next.set(name, value) : next.delete(name)));
    // The search box needs to tell these changes from a reset.
    setParams(next, { replace: true, state: { visit, fromFilters } });
  }
  const updateParam = (name, value) => updateParams({ [name]: value });

  // Leaves out `fromFilters` so the search box empties too.
  const resetParams = (names) => updateParams(Object.fromEntries(names.map((name) => [name, ""])), false);

  const results = useMemo(() => {
    const name = search.trim().toLowerCase();
    return (gyms ?? [])
      .map((gym) => (coords && hasCoordinates(gym) ? { ...gym, distance: distanceInMiles(coords, gym) } : gym))
      .filter((gym) => gym.gym_name.toLowerCase().includes(name))
      .filter((gym) => equipment.every((id) => !equipmentMatches[id] || equipmentMatches[id].has(gym.gym_id)))
      .filter((gym) => !rating || Number(gym.average_rating ?? 0) >= Number(rating))
      // Without a location there's nothing to measure from, so show every gym.
      .filter((gym) => !within || !coords || gym.distance <= Number(within))
      .sort(sorter(sort, ascending));
  }, [gyms, coords, search, equipment, equipmentMatches, rating, within, sort, ascending]);
  const mapped = useMemo(() => results.filter(hasCoordinates), [results]);
  const allMapped = useMemo(() => (gyms ?? []).filter(hasCoordinates), [gyms]);

  const linkTo = useCallback((gym) => ({ to: `/gyms/${gym.gym_id}`, state: { gymSearch: query, gym } }), [query]);

  if (failed) {
    return <Page><p className="mt-4 text-danger" role="alert">Couldn't load gyms. Refresh the page to try again.</p></Page>;
  }
  if (gyms === null) {
    return <Page><p className="mt-4 text-muted" role="status">Loading gyms… The first visit can take about a minute.</p></Page>;
  }

  const equipmentName = (id) => equipmentTypes.find((type) => String(type.equipment_type_id) === id)?.equipment_name;
  const activeFilters = [
    ...equipment.map((id) => ({
      key: `equipment-${id}`, label: equipmentName(id) ?? "Equipment",
      remove: () => updateParam("equipment", equipment.filter((item) => item !== id).join()),
    })),
    within && {
      key: "within", label: `${distanceLabel(within)}${coords ? "" : " (needs your location)"}`,
      remove: () => updateParam("within", ""),
    },
    rating && { key: "rating", label: ratingLabel(rating), remove: () => updateParam("rating", "") },
    search.trim() && { key: "search", label: `Name: “${search.trim()}”`, remove: () => resetParams(["search"]) },
  ].filter(Boolean);
  const SortIcon = ascending ? ArrowUp : ArrowDown;
  const unmapped = results.length - mapped.length;

  return (
    <Page>
      <LocationPrompt />

      <GymFilters
        values={{ search, equipment, rating, within }} onChange={updateParam}
        equipmentTypes={equipmentTypes} equipmentFailed={equipmentFailed} canUseDistance={Boolean(coords)}
      />
      <DistanceNote ignored={Boolean(within)} />
      <ActiveFilters filters={activeFilters} onClear={() => resetParams(FILTERS)} />

      <div className="my-5 flex flex-wrap items-center gap-x-4 gap-y-3">
        <p role="status" className="mr-auto text-sm text-muted">
          {equipmentLoading ? "Filtering by equipment…" : `${results.length} ${results.length === 1 ? "gym" : "gyms"} found`}
        </p>
        {view === "list" && (
          <div className="order-last flex w-full flex-wrap items-center gap-2 sm:order-none sm:w-auto">
            <Select
              inline label="Sort by" value={sort}
              onChange={(event) => updateParams({ sort: event.target.value === "rating" ? "rating" : "", order: "" })}
              options={[
                { value: "distance", label: coords ? "Distance" : "Distance (location off)", disabled: !coords },
                { value: "rating", label: "Rating" },
              ]}
            />
            <button
              type="button" title="Reverse the order"
              onClick={() => updateParams(reversed ? { order: "" } : { order: "reverse", sort })}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm hover:border-primary hover:text-primary"
            >
              <SortIcon className="h-4 w-4" aria-hidden="true" /> {sorts[sort].labels[ascending ? 0 : 1]}
              <span className="sr-only">, reverse the order</span>
            </button>
          </div>
        )}
        <div role="group" aria-label="View" className="flex rounded-lg border border-border bg-surface p-1">
          {views.map(({ id, label, icon: Icon }) => (
            <button
              key={id} type="button" aria-pressed={view === id}
              onClick={() => updateParam("view", id === "list" ? id : "")}
              className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                view === id ? "bg-primary text-white" : "text-muted hover:text-primary"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" /> {label}
            </button>
          ))}
        </div>
      </div>

      {results.length === 0 && !equipmentLoading && (view === "list" || allMapped.length === 0) && (
        <div className="min-h-[max(65vh,20rem)]">
          <Card><p>No gyms match. Try a different search, or clear the filters.</p></Card>
        </div>
      )}
      {results.length > 0 && view === "list" && opened && (
        <GymList gyms={results} sort={sort} ascending={ascending} showDistance={Boolean(coords)} linkTo={linkTo} />
      )}
      {view === "map" && opened && allMapped.length > 0 && (
        <GymMap gyms={mapped} allGyms={allMapped} within={coords ? within : ""} linkTo={linkTo} />
      )}
      {view === "map" && unmapped > 0 && (
        <p className="mt-3 text-sm text-muted">
          {unmapped} {unmapped === 1 ? "gym isn't" : "gyms aren't"} on the map because we don't have {unmapped === 1 ? "its" : "their"} exact location.{" "}
          <button type="button" onClick={() => updateParam("view", "list")} className="font-semibold text-primary underline">See the list</button>
        </p>
      )}
    </Page>
  );
}

// Each time the page is opened, from the menu or a link, it starts fresh.
// Changing filters replaces the URL but carries the visit along.
export default function Gyms() {
  usePageTitle("Explore gyms");
  const { key, state } = useLocation();
  const visit = state?.visit ?? key;
  return <ExploreGyms key={visit} visit={visit} />;
}
