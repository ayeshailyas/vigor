import { useEffect } from "react";

// Names the browser tab, which screen readers also announce. Every page sets one,
// and dashboard and account pages do it through PageHeader.
export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Vigor` : "Vigor: free outdoor gyms near you";
  }, [title]);
}
