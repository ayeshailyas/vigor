import { Link } from "react-router-dom";
import { useAuth } from "../../context/auth";

// Why a gym can't be added or reopened, and who can do something about it.
export default function GymLimitNote({ maxGyms }) {
  const { user } = useAuth();
  return (
    <p className="mb-6 rounded-lg border border-amber-300 bg-amber-50 p-4">
      Your plan allows {maxGyms} open {maxGyms === 1 ? "gym" : "gyms"}, and you're using all of them. To add or reopen one, close another or{" "}
      {user.is_manager
        ? <Link to="/staff/subscription" className="font-semibold text-primary underline">change your plan</Link>
        : "ask your manager to change the plan"}.
    </p>
  );
}
