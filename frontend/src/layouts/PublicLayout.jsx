import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import SessionNotice from "../components/SessionNotice";

// Jump to #section links (like /#section) and start new pages at the top.
function useScrollOnNavigate() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);
}

export default function PublicLayout() {
  useScrollOnNavigate();

  return (
    <div className="min-h-screen flex flex-col">

      <Navbar />
      <SessionNotice />

      <main className="flex-1">
        <Outlet />
      </main>

      <Footer />

    </div>
  );
}
