import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth";

export default function LogoutButton({ className = "" }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  function handleClick() {
    logout();
    navigate("/");
  }

  return (
    <button type="button" onClick={handleClick} className={`rounded-lg border px-4 py-2 text-sm ${className}`}>
      Log out
    </button>
  );
}
