export default function Table({ headers, empty = "Nothing to show.", children }) {
  if (children.length === 0) return <p className="mt-4 text-muted">{empty}</p>;

  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full text-left text-sm [&_td]:py-3 [&_td]:pr-4 [&_th]:whitespace-nowrap [&_th]:py-2 [&_th]:pr-4 [&_th]:font-medium">
        <thead className="border-b border-border text-muted">
          <tr>{headers.map((header) => <th key={header} scope="col">{header}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-border">{children}</tbody>
      </table>
    </div>
  );
}
