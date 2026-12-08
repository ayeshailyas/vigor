export default function ErrorMessage({
  message = "Something went wrong."
}) {
  return (
    <div
      role="alert"
      className="bg-red-50 border border-red-200 text-danger rounded-lg p-4"
    >
      {message}
    </div>
  );
}