import { Link, useLocation } from "react-router-dom";
import { Mail, MapPin, Phone } from "lucide-react";
import { dashboardPath, settingsPath, useAuth } from "../context/auth";
import { memberLinks } from "../data/memberLinks";
import { contactEmail, siteInfo } from "../data/siteInfo";
import { landingPage, loginState } from "../utils/authRedirect";

function footerColumns(user, location) {
  const explore = { label: "Explore gyms", to: "/gyms" };
  if (!user) {
    return [
      { title: "Explore", links: [{ label: "Home", to: "/" }, explore, { label: "For cities", to: "/for-cities" }] },
      {
        title: "Account",
        links: [
          { label: "Log in", to: "/login", state: loginState(location) },
          { label: "Sign up", to: "/register", state: loginState(location) },
        ],
      },
    ];
  }
  // Nothing else opens until they replace their temporary password.
  if (user.must_change_password) return [];
  const ownLinks = user.role === "Member" ? memberLinks : [{ label: "Dashboard", to: dashboardPath(user) }];
  return [
    { title: "Explore", links: [explore] },
    { title: "Account", links: [...ownLinks, { label: "Settings", to: settingsPath(user) }] },
  ];
}

// For the public site and account pages. Dashboards have their own short one.
export default function Footer() {
  const { user, status } = useAuth();
  const location = useLocation();
  const email = contactEmail(user);
  // Waits until we know who this is, so the wrong links don't flash.
  const columns = status === "loading" ? [] : footerColumns(user, location);

  return (
    <footer className="bg-primary text-green-100">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.5fr]">
        <div>
          <Link to={user ? landingPage(user) : "/"} className="text-2xl font-bold text-white">Vigor</Link>
          <p className="mt-3 max-w-xs text-sm">Free outdoor fitness, close to home.</p>
        </div>

        {columns.map(({ title, links }) => (
          <nav key={title} aria-label={title}>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">{title}</h2>
            <ul className="mt-4 grid gap-2 text-sm">
              {links.map(({ label, to, state }) => (
                <li key={to}><Link to={to} state={state} className="hover:text-white hover:underline">{label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white">Get in touch</h2>
          <ul className="mt-4 grid gap-2 text-sm">
            <li>
              <a href={`mailto:${email}`} className="flex items-center gap-2 hover:text-white hover:underline">
                <Mail className="h-4 w-4" aria-hidden="true" /> {email}
              </a>
            </li>
            <li>
              <a href={siteInfo.phoneHref} className="flex items-center gap-2 hover:text-white hover:underline">
                <Phone className="h-4 w-4" aria-hidden="true" /> {siteInfo.phone}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4" aria-hidden="true" /> {siteInfo.city}
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs sm:px-6">
          <p>© {new Date().getFullYear()} Vigor. All rights reserved.</p>
          <p>Making outdoor fitness accessible to everyone.</p>
        </div>
      </div>
    </footer>
  );
}
