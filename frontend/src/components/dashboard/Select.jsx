// A labelled dropdown. Options are strings or { value, label, disabled }.
export default function Select({ label, options, inline = false, ...props }) {
  return (
    <label className={inline ? "flex items-center gap-2 text-sm" : "grid min-w-0 gap-2 text-sm font-medium"}>
      {label}
      <select className="min-w-0 rounded-lg border border-border bg-surface px-3 py-2.5 font-normal" {...props}>
        {options.map((option) => {
          const { value, label: text, disabled } = typeof option === "string" ? { value: option, label: option } : option;
          return <option key={value} value={value} disabled={disabled}>{text}</option>;
        })}
      </select>
    </label>
  );
}
