import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

// A dropdown of checkboxes. `selected` is a list of equipment_type_ids as strings.
export default function EquipmentPicker({ types, selected, onChange }) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const button = useRef(null);
  const id = useId();

  useEffect(() => {
    if (!open) return undefined;

    function closeOutside(event) {
      if (!root.current.contains(event.target)) setOpen(false);
    }
    function closeOnEscape(event) {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current.focus();
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  function toggle(type) {
    onChange(selected.includes(type) ? selected.filter((item) => item !== type) : [...selected, type]);
  }

  const only = selected.length === 1 && types.find((type) => String(type.equipment_type_id) === selected[0]);
  const summary = selected.length === 0 ? "All equipment" : (only ? only.equipment_name : `${selected.length} selected`);

  return (
    <div ref={root} className="relative grid gap-2 text-sm font-medium">
      <span id={`${id}-label`}>Equipment</span>
      <button
        ref={button} id={`${id}-button`} type="button" disabled={types.length === 0}
        aria-expanded={open} aria-controls={`${id}-options`} aria-labelledby={`${id}-label ${id}-button`}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 text-left text-base font-normal disabled:opacity-60"
      >
        <span className="truncate">{summary}</span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>

      {open && (
        <fieldset id={`${id}-options`} className="absolute inset-x-0 top-full z-20 mt-1 max-h-96 overflow-y-auto rounded-lg border border-border bg-surface p-2 shadow-lg">
          <legend className="sr-only">Equipment</legend>
          <p className="px-2 py-1 text-xs font-normal text-muted">Shows gyms that have everything you pick.</p>
          {types.map((type) => {
            const value = String(type.equipment_type_id);
            return (
              <label key={value} className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-base font-normal hover:bg-green-50">
                <input type="checkbox" checked={selected.includes(value)} onChange={() => toggle(value)} className="h-4 w-4 shrink-0 accent-primary" />
                {type.equipment_name}
              </label>
            );
          })}
        </fieldset>
      )}
    </div>
  );
}
