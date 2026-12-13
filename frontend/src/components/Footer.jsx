import { Link } from "react-router-dom";
import { Mail, MapPin, Phone } from "lucide-react";
import { siteInfo } from "../data/siteInfo";

const columns = [
  {
    title: "Explore",
    links: [
      { label: "Home", to: "/" },
      { label: "Find gyms", to: "/gyms" },
      { label: "For cities", to: "/for-cities" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Log in", to: "/login" },
      { label: "Create account", to: "/register" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Contact us", href: `mailto:${siteInfo.email}` },
      { label: "Report equipment", to: "/gyms" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="bg-primary text-green-100">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_1.5fr]">
        <div>
          <Link to="/" className="text-2xl font-bold text-white">Vigor</Link>
          <p className="mt-3 max-w-xs text-sm">Free outdoor fitness, close to home.</p>
        </div>

        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-white">{column.title}</h2>
            <ul className="mt-4 grid gap-2 text-sm">
              {column.links.map((link) => (
                <li key={link.label}>
                  {link.href ? (
                    <a href={link.href} className="hover:text-white hover:underline">{link.label}</a>
                  ) : (
                    <Link to={link.to} className="hover:text-white hover:underline">{link.label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white">Get in touch</h2>
          <ul className="mt-4 grid gap-2 text-sm">
            <li>
              <a href={`mailto:${siteInfo.email}`} className="flex items-center gap-2 hover:text-white hover:underline">
                <Mail className="h-4 w-4" aria-hidden="true" /> {siteInfo.email}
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
