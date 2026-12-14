import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function BackToGyms() {
  return (
    <Link to="/staff/gyms" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
      <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All gyms
    </Link>
  );
}
