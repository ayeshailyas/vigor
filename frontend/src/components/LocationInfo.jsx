import { useState } from "react";
import { createPortal } from "react-dom";
import Dialog from "./dashboard/Dialog";

// Keep this in step with LocationProvider.jsx and the map in GymMap.jsx.
const sections = [
  {
    title: "What we use it for",
    points: [
      "Showing how far each gym is, and filtering and sorting by distance.",
      "Opening the map near you and marking where you are.",
    ],
  },
  {
    title: "What happens to it",
    points: [
      "Distances are worked out in your browser. Your position is never sent to Vigor or saved in your account.",
      "Your browser checks where you are when you turn location on and when you open or refresh Vigor. It doesn't follow you as you move.",
      "Your position is forgotten when you close or refresh the page. We only remember whether you turned location on or off, and that's kept in this browser.",
    ],
  },
  {
    title: "What other services can see",
    points: [
      "Map pictures come from OpenStreetMap. Like any map site, it can tell which area you're looking at, and the map opens near you when location is on. It isn't given your exact position.",
      "Get directions opens Google Maps with the gym's position, not yours. Google may ask for your location itself.",
    ],
  },
  {
    title: "How to turn it off",
    points: [
      "Choose \"Stop using my location\" at any time. Vigor won't use it again until you turn it back on.",
      "To remove the permission completely, use your browser's settings for this site.",
      "You can still search, filter, and use the map without it.",
    ],
  },
];

// A link that explains how location is used. Goes beside anything that asks for it.
export default function LocationInfo({ className = "" }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button" onClick={() => setOpen(true)} aria-haspopup="dialog"
        className={`text-left text-sm font-medium text-primary underline underline-offset-4 hover:text-primary-hover ${className}`}
      >
        How we use your location
      </button>
      {/* Outside the surrounding text, so it doesn't pick up its styles. */}
      {open && createPortal(
        <Dialog title="How we use your location" onClose={() => setOpen(false)}>
          <div className="grid gap-5 text-sm">
            {sections.map(({ title, points }) => (
              <section key={title}>
                <h3 className="text-base font-semibold text-primary">{title}</h3>
                <ul className="mt-2 grid list-disc gap-1.5 pl-5">
                  {points.map((point) => <li key={point}>{point}</li>)}
                </ul>
              </section>
            ))}
          </div>
        </Dialog>,
        document.body,
      )}
    </>
  );
}
