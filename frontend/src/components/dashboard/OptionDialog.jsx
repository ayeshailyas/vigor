import { useState } from "react";
import FormDialog from "./FormDialog";

// One dialog for everything that can be done to an item, with what each choice
// means. Options are { label, text, danger, onSubmit }.
export default function OptionDialog({ title, options, onClose, children }) {
  const [selected, setSelected] = useState(null);

  return (
    <FormDialog
      title={title} submitLabel={selected?.label ?? "Choose an option"} submitDisabled={!selected}
      danger={selected?.danger} onSubmit={() => selected.onSubmit()} onClose={onClose}
    >
      {children}
      <fieldset className="grid gap-2">
        <legend className="sr-only">What do you want to do?</legend>
        {options.map((option) => (
          <label
            key={option.label}
            className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 text-sm has-checked:border-primary has-checked:bg-green-50"
          >
            <input
              type="radio" name="option" value={option.label} className="mt-0.5 h-4 w-4 shrink-0 accent-primary"
              checked={selected?.label === option.label} onChange={() => setSelected(option)}
            />
            <span>
              <span className={`font-medium ${option.danger ? "text-danger" : ""}`}>{option.label}</span>
              <span className="block text-muted">{option.text}</span>
            </span>
          </label>
        ))}
      </fieldset>
    </FormDialog>
  );
}
