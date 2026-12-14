import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, LogOut, Settings } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { dashboardPath, settingsPath, useAuth } from "../context/auth";

const itemStyle = "flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-green-50 hover:text-primary focus-visible:bg-green-50";

// The same for every role: the person's name, which opens Settings and Log out.
// `detail` is a second line under the name, `dark` is for green backgrounds, and
// `up` opens it upwards.
export default function AccountMenu({ name, detail, dark = false, up = false }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const menu = useRef(null);
  const button = useRef(null);
  const id = useId();

  useEffect(() => {
    if (!open) return undefined;
    function closeOutside(event) {
      if (!menu.current.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  function handleKeyDown(event) {
    if (event.key !== "Escape" || !open) return;
    setOpen(false);
    button.current.focus();
  }

  // Tabbing out closes it. A click has no relatedTarget in some browsers.
  function handleBlur({ relatedTarget }) {
    if (relatedTarget && !menu.current.contains(relatedTarget)) setOpen(false);
  }

  // Members stay where they are if the page is public. RequireRole sends everyone
  // on a private page to the login page.
  function handleLogout() {
    logout();
    if (dashboardPath(user)) navigate("/login", { replace: true });
  }

  return (
    <div ref={menu} onKeyDown={handleKeyDown} onBlur={handleBlur} className="relative min-w-0">
      <button
        ref={button} type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}
        className={`flex w-full min-w-0 items-center gap-2 rounded-lg p-1.5 text-left text-sm transition-colors ${dark ? "hover:bg-white/10" : "hover:bg-green-50"}`}
      >
        <span
          aria-hidden="true"
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold uppercase ${dark ? "bg-white text-primary" : "bg-primary text-white"}`}
        >
          {user.first_name.charAt(0)}{user.last_name.charAt(0)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="sr-only">Account menu, </span>
          <span className={`block truncate font-medium ${detail ? "" : "max-w-32"}`}>{name ?? user.first_name}</span>
          {detail && <span className="block truncate text-xs text-green-200">{detail}</span>}
        </span>
        <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${open !== up ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>

      <ul
        id={id} hidden={!open}
        className={`absolute z-50 w-44 overflow-hidden rounded-xl border border-border bg-surface text-text shadow-lg ${up ? "bottom-full left-0 mb-2" : "right-0 top-full mt-2"}`}
      >
        {/* Nothing else opens until they replace their temporary password. */}
        {!user.must_change_password && (
          <li className="border-b border-border">
            <Link to={settingsPath(user)} onClick={() => setOpen(false)} className={itemStyle}>
              <Settings className="h-4 w-4 shrink-0" aria-hidden="true" /> Settings
            </Link>
          </li>
        )}
        <li>
          <button type="button" onClick={handleLogout} className={itemStyle}>
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" /> Log out
          </button>
        </li>
      </ul>
    </div>
  );
}
