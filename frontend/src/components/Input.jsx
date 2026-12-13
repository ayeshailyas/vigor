import { useId } from "react";

export default function Input({
  label,
  error,
  className = "",
  id,
  "aria-describedby": describedBy,
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium">
          {label}
        </label>
      )}

      <input
        id={inputId}
        className={`w-full px-4 py-2.5 rounded-lg border bg-surface outline-none focus:ring-2 focus:ring-primary ${
          error ? "border-danger" : "border-border"
        } ${className}`}
        aria-invalid={Boolean(error)}
        aria-describedby={[error && `${inputId}-error`, describedBy].filter(Boolean).join(" ") || undefined}
        {...props}
      />

      {error && (
        <p id={`${inputId}-error`} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}