import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// Jump to #section links (like /#section) and start new pages at the top.
export function useScrollOnNavigate() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);
}
