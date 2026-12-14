import { Outlet } from "react-router-dom";
import Footer from "../components/Footer";
import Navbar from "../components/Navbar";
import SessionNotice from "../components/SessionNotice";
import SkipLink from "../components/SkipLink";
import { useScrollOnNavigate } from "../utils/useScrollOnNavigate";

// Everything except the dashboards: the public site, login, and members' own pages.
export default function PublicLayout() {
  useScrollOnNavigate();

  return (
    <div className="flex min-h-screen flex-col">
      <SkipLink />
      <Navbar />
      <SessionNotice />
      <main id="content" tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
