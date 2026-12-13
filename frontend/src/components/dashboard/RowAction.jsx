export default function RowAction({ danger = false, ...props }) {
  return (
    <button
      type="button"
      className={`whitespace-nowrap py-1 text-sm font-semibold underline-offset-4 hover:underline disabled:opacity-50 ${danger ? "text-danger" : "text-primary"}`}
      {...props}
    />
  );
}
