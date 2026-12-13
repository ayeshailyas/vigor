import { useCallback, useEffect, useState } from "react";
import { LocationContext } from "./location";

// The user's position is kept in memory only, never saved or sent anywhere.
// We remember just whether they've answered our prompt, so it isn't shown again.
const PROMPT_KEY = "vigor.locationPrompt";

const supported = typeof navigator !== "undefined" && "geolocation" in navigator;

export default function LocationProvider({ children }) {
  const [coords, setCoords] = useState(null);
  // idle | locating | ready | denied | unavailable | unsupported
  const [status, setStatus] = useState(supported ? "idle" : "unsupported");
  const [prompted, setPrompted] = useState(() => localStorage.getItem(PROMPT_KEY) !== null);

  const locate = useCallback(() => {
    if (!supported) return;
    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      ({ coords: position }) => {
        setCoords({ latitude: position.latitude, longitude: position.longitude });
        setStatus("ready");
      },
      (error) => setStatus(error.code === error.PERMISSION_DENIED ? "denied" : "unavailable"),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 },
    );
  }, []);

  // If the browser already has permission from an earlier visit, locate quietly.
  useEffect(() => {
    if (!supported || !navigator.permissions) return;
    navigator.permissions.query({ name: "geolocation" })
      .then((permission) => {
        if (permission.state === "granted") locate();
        if (permission.state === "denied") setStatus("denied");
      })
      .catch(() => {});
  }, [locate]);

  function answerPrompt(allow) {
    localStorage.setItem(PROMPT_KEY, allow ? "allowed" : "dismissed");
    setPrompted(true);
    if (allow) locate();
  }

  const showPrompt = supported && !prompted && status === "idle";

  return (
    <LocationContext.Provider value={{ coords, status, locate, showPrompt, answerPrompt }}>
      {children}
    </LocationContext.Provider>
  );
}
