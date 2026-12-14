import { useCallback, useEffect, useRef, useState } from "react";
import { LocationContext } from "./location";

// The user's position is kept in memory only, never saved or sent anywhere.
// We remember just their answer to our prompt, so it isn't shown again:
// allowed | dismissed | off (they stopped sharing, so don't locate on our own).
const PROMPT_KEY = "vigor.locationPrompt";

// Browsers only share location with https:// pages and localhost.
const secure = window.isSecureContext;
const supported = secure && "geolocation" in navigator;

export default function LocationProvider({ children }) {
  const [coords, setCoords] = useState(null);
  // idle | locating | ready | denied | unavailable | unsupported | insecure
  const [status, setStatus] = useState(supported ? "idle" : (secure ? "unsupported" : "insecure"));
  const [prompted, setPrompted] = useState(() => localStorage.getItem(PROMPT_KEY) !== null);

  // Counts requests, so an answer that arrives after a newer request or a stop is ignored.
  const request = useRef(0);

  const locate = useCallback(() => {
    if (!supported) return;
    request.current += 1;
    const current = request.current;
    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      ({ coords: position }) => {
        if (request.current !== current) return;
        setCoords({ latitude: position.latitude, longitude: position.longitude });
        setStatus("ready");
      },
      (error) => {
        if (request.current === current) setStatus(error.code === error.PERMISSION_DENIED ? "denied" : "unavailable");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 },
    );
  }, []);

  // If the browser already has permission from an earlier visit, locate quietly.
  useEffect(() => {
    if (!supported || !navigator.permissions) return;
    navigator.permissions.query({ name: "geolocation" })
      .then((permission) => {
        if (permission.state === "granted" && localStorage.getItem(PROMPT_KEY) !== "off") locate();
        if (permission.state === "denied") setStatus("denied");
      })
      .catch(() => {});
  }, [locate]);

  function remember(answer) {
    localStorage.setItem(PROMPT_KEY, answer);
    setPrompted(true);
  }

  function share() {
    remember("allowed");
    locate();
  }

  // Pages can't take back the browser's permission, so we stop using it instead.
  function forget() {
    request.current += 1;
    remember("off");
    setCoords(null);
    setStatus("idle");
  }

  function answerPrompt(allow) {
    if (allow) share();
    else remember("dismissed");
  }

  const showPrompt = supported && !prompted && status === "idle";

  return (
    <LocationContext.Provider value={{ coords, status, locate: share, forget, showPrompt, answerPrompt }}>
      {children}
    </LocationContext.Provider>
  );
}
