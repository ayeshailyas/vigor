export default function Button({
  children,
  variant = "primary",
  className = "",
  type = "button",
  ...props
}) {
  const variants = {
    primary: "bg-primary text-white hover:bg-primary-hover",
    secondary: "bg-secondary text-text hover:bg-green-400",
    outline: "border border-primary text-primary hover:bg-green-50",
    danger: "bg-danger text-white hover:bg-red-700",
  };

  return (
    <button
      type={type}
      className={`px-5 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}