// A heading with a count, then one row per child. Each child is an <li>. Pass `count` when only
// some of them are shown.
export default function ListSection({ title, description, empty, count, children }) {
  return (
    <section aria-label={title}>
      <h2 className="text-xl font-bold text-primary">
        {title}<span className="ml-2 text-base font-medium text-muted">{count ?? children.length}</span>
      </h2>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      {children.length === 0 ? <p className="mt-3 rounded-xl border border-border bg-surface px-5 py-4 text-sm text-muted">{empty}</p> : (
        <ul className="mt-3 divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface shadow-sm">{children}</ul>
      )}
    </section>
  );
}
