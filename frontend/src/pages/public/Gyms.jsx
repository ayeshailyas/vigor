import { Link, useSearchParams } from "react-router-dom";
import Card from "../../components/Card";
import Input from "../../components/Input";
import { mockEquipmentTypes } from "../../data/mockEquipmentTypes";
import { mockGyms } from "../../data/mockGyms";
import { mockInventory } from "../../data/mockInventory";
import LocationPrompt from "../../components/LocationPrompt";
import LocationStatus from "../../components/LocationStatus";
import { useUserLocation } from "../../context/location";
import { formatDistance, sortByDistance } from "../../utils/distance";

export default function Gyms() {
  const [filters, setFilters] = useSearchParams();
  const search = filters.get("search") ?? "";
  const equipment = mockEquipmentTypes.find(
    (type) => String(type.equipment_type_id) === filters.get("equipment"),
  );
  const query = search.trim().toLowerCase();
  const matchingGyms = mockGyms.filter((gym) => {
    const matchesSearch = `${gym.gym_name} ${gym.address}`.toLowerCase().includes(query);
    const matchesEquipment = !equipment || mockInventory.some(
      (item) => item.gym_id === gym.gym_id && item.equipment_type_id === equipment.equipment_type_id,
    );
    return matchesSearch && matchesEquipment;
  });
  const { coords } = useUserLocation();
  const sortedGyms = coords ? sortByDistance(matchingGyms, coords) : matchingGyms;

  function updateFilter(name, value) {
    const nextFilters = new URLSearchParams(filters);
    if (value) nextFilters.set(name, value);
    else nextFilters.delete(name);
    setFilters(nextFilters, { replace: true });
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-16">
      <h1 className="text-4xl font-bold text-primary">Explore gyms</h1>
      <p className="mt-3 text-muted">Find an outdoor gym by name, location, or equipment.</p>

      <div className="mt-6 grid gap-4 rounded-xl border border-border bg-surface p-4 sm:grid-cols-2">
        <Input label="Search gyms" type="search" placeholder="Gym name or borough" value={search}
          onChange={(event) => updateFilter("search", event.target.value)} />
        <label className="flex flex-col gap-2 text-sm font-medium">
          Equipment
          <select
            value={equipment?.equipment_type_id ?? ""}
            onChange={(event) => updateFilter("equipment", event.target.value)}
            className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 text-base focus:ring-2 focus:ring-primary"
          >
            <option value="">All equipment</option>
            {mockEquipmentTypes.map((type) => (
              <option key={type.equipment_type_id} value={type.equipment_type_id}>{type.equipment_name}</option>
            ))}
          </select>
        </label>
      </div>

      <LocationPrompt />
      <div className="my-5 flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted">
          {sortedGyms.length} {sortedGyms.length === 1 ? "gym" : "gyms"} found
        </p>
        <LocationStatus />
      </div>
      {sortedGyms.length === 0 ? (
        <Card>
          <p>Try another search or equipment filter.</p>
          <button type="button" onClick={() => setFilters({}, { replace: true })} className="mt-3 font-semibold text-primary underline">
            Clear filters
          </button>
        </Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sortedGyms.map((gym) => (
            <li key={gym.gym_id}>
              <Card className="flex h-full flex-col">
                {gym.distance !== undefined && (
                  <span className="mb-2 self-start rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-semibold text-primary">
                    {formatDistance(gym.distance)} away
                  </span>
                )}
                <h2 className="text-xl font-bold text-primary">
                  <Link to={`/gyms/${gym.gym_id}`} state={{ gymSearch: filters.toString() }} className="underline-offset-4 hover:underline">
                    {gym.gym_name}
                  </Link>
                </h2>
                <p className="mt-2 text-muted">{gym.address}</p>
                <p className="mt-4 text-sm">{gym.accessibility_info}</p>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
