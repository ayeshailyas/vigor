import { X } from "lucide-react";

// The filters in use, each with its own remove button.
// `filters` is a list of { key, label, remove }.
export default function ActiveFilters({ filters, onClear }) {
  if (filters.length === 0) return null;

  return (
    <div role="group" aria-label="Active filters" className="mt-4 flex flex-wrap items-center gap-2 text-sm">
      {filters.map(({ key, label, remove }) => (
        <button
          key={key} type="button" onClick={remove} aria-label={`Remove filter: ${label}`}
          className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-primary/25 bg-green-50 py-1.5 pl-3 pr-2 font-medium text-primary hover:border-primary hover:bg-green-100"
        >
          <span className="truncate">{label}</span>
          <X className="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      ))}
      <button type="button" onClick={onClear} className="px-2 py-1.5 font-semibold text-primary underline-offset-4 hover:underline">
        Clear all filters
      </button>
    </div>
  );
}
