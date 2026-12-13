export default function Card({
  children,
  className = "",
  ...props
}) {
  return (
    <div
      className={`bg-surface border border-border rounded-xl p-6 shadow-sm ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}