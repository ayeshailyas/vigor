import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { MapPinOff } from "lucide-react";
import Input from "../Input";
import Select from "../dashboard/Select";
import EquipmentPicker from "./EquipmentPicker";
import { DISTANCES, RATINGS, distanceLabel, ratingLabel } from "../../utils/gymFilters";

// The URL updates a moment after each key press, so the box keeps its own text.
// It follows the URL only when something else changed it, such as "Clear filters".
function SearchBox({ value, onChange }) {
  const input = useRef(null);
  const { state } = useLocation();

  useEffect(() => {
    if (!state?.fromFilters) input.current.value = value;
  }, [value, state]);

  return (
    <Input
      ref={input} label="Gym name" type="search" placeholder="Search by name"
      defaultValue={value} onChange={(event) => onChange(event.target.value)}
    />
  );
}

// `values` and `onChange(name, value)` mirror the page's URL parameters.
export default function GymFilters({ values, onChange, equipmentTypes, equipmentFailed, canUseDistance }) {
  const select = (name) => ({
    name,
    value: values[name],
    onChange: (event) => onChange(name, event.target.value),
  });

  return (
    <div className="mt-6 grid grid-cols-2 items-start gap-4 rounded-xl border border-border bg-surface p-4 [&_select]:h-11.5 [&_select]:w-full [&_select]:min-w-0 [&_select]:text-base lg:grid-cols-[1.5fr_1fr_1fr_1.5fr]">
      <div className="col-span-2 lg:col-span-1">
        <EquipmentPicker types={equipmentTypes} selected={values.equipment} onChange={(ids) => onChange("equipment", ids.join())} />
        {equipmentFailed && <p className="mt-2 text-xs text-danger">Couldn't apply the equipment filter.</p>}
      </div>
      {canUseDistance ? (
        <Select
          label="Distance" {...select("within")}
          options={[{ value: "", label: "Any" }, ...DISTANCES.map((value) => ({ value, label: distanceLabel(value) }))]}
        />
      ) : (
        <div className="relative text-muted [&_select]:cursor-not-allowed [&_select]:appearance-none [&_select]:border-dashed [&_select]:border-gray-400 [&_select]:bg-gray-200 [&_select]:pl-9 [&_select]:text-gray-600 [&_select]:opacity-100">
          <Select label="Distance" name="within" disabled value="" options={[{ value: "", label: "Location off" }]} />
          <MapPinOff className="pointer-events-none absolute bottom-3.75 left-3 h-4 w-4 text-gray-600" aria-hidden="true" />
        </div>
      )}
      <Select
        label="Rating" {...select("rating")}
        options={[{ value: "", label: "Any" }, ...RATINGS.map((value) => ({ value, label: ratingLabel(value) }))]}
      />
      <div className="col-span-2 lg:col-span-1">
        <SearchBox value={values.search} onChange={(value) => onChange("search", value)} />
      </div>
    </div>
  );
}
