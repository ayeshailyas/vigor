export default function LoadingSpinner() {
  return (
    <div
      className="flex justify-center items-center p-8"
      role="status"
    >
      <div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" />
      <span className="sr-only">Loading...</span>
    </div>
  );
}