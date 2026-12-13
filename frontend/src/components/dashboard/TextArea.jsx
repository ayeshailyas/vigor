export default function TextArea({ label, ...props }) {
  return (
    <label className="grid gap-2 text-sm font-medium">
      {label}
      <textarea
        rows={3}
        className="rounded-lg border border-border bg-surface px-4 py-2.5 font-normal outline-none focus:ring-2 focus:ring-primary"
        {...props}
      />
    </label>
  );
}
