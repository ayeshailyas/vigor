import { X } from "lucide-react";
import { useAuth } from "../context/auth";

// Explains why the user was signed out, for example when a session expires.
export default function SessionNotice() {
  const { notice, dismissNotice } = useAuth();

  return (
    <div role="status">
      {notice && (
        <div className="flex items-center justify-center gap-4 border-b border-amber-200 bg-amber-50 px-6 py-3 text-sm">
          <p>{notice}</p>
          <button type="button" onClick={dismissNotice} aria-label="Dismiss message">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
