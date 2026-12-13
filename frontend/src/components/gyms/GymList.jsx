import { useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import GymRating from "./GymRating";
import { formatDistance } from "../../utils/distance";
import { getListTop, savePlace } from "../../utils/explorePlace";

// A table on larger screens, which scrolls inside a box as tall as the map, and
// cards on phones, which scroll with the page. `linkTo(gym)` gives the path and
// router state for a gym's page.
export default function GymList({ gyms, sort, ascending, showDistance, linkTo }) {
  const navigate = useNavigate();
  const ariaSort = (column) => (sort === column ? (ascending ? "ascending" : "descending") : undefined);
  const distance = (gym) => (gym.distance === undefined ? "Unknown" : formatDistance(gym.distance));

  // Return to where they were in the table. Different gyms or a new order start at the top.
  const table = useRef(null);
  const shown = useRef(null);
  const order = gyms.map((gym) => gym.gym_id).join();
  useEffect(() => {
    if (shown.current === order) return;
    table.current.scrollTop = shown.current === null ? getListTop() : 0;
    shown.current = order;
  }, [order]);

  function openRow(event, gym) {
    if (event.target.closest("a")) return; // The link handles its own clicks.
    const { to, state } = linkTo(gym);
    navigate(to, { state });
  }

  return (
    <>
      <div
        ref={table} tabIndex={0} role="region" aria-label="List of gyms"
        onScroll={(event) => savePlace({ listTop: event.currentTarget.scrollTop })}
        className="hidden h-[65vh] min-h-80 overflow-y-auto rounded-xl border border-border bg-surface shadow-sm md:block"
      >
        <table className="w-full text-left text-sm [&_td]:px-4 [&_td]:py-4 [&_th]:px-4 [&_th]:py-3 [&_th]:font-medium">
          <caption className="sr-only">Matching gyms</caption>
          <thead className="sticky top-0 bg-surface text-muted shadow-[0_1px_0_var(--color-border)]">
            <tr>
              <th scope="col">Gym</th>
              <th scope="col">Address</th>
              {showDistance && <th scope="col" aria-sort={ariaSort("distance")}>Distance</th>}
              <th scope="col" aria-sort={ariaSort("rating")}>Rating</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {gyms.map((gym) => (
              <tr key={gym.gym_id} onClick={(event) => openRow(event, gym)} className="cursor-pointer hover:bg-green-50">
                <td>
                  <Link {...linkTo(gym)} className="text-base font-semibold text-primary underline-offset-4 hover:underline">{gym.gym_name}</Link>
                </td>
                <td className="text-muted">{gym.address}</td>
                {showDistance && <td className="whitespace-nowrap">{distance(gym)}</td>}
                <td><GymRating gym={gym} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul aria-label="Matching gyms" className="grid min-h-[65vh] content-start gap-3 md:hidden">
        {gyms.map((gym) => (
          <li key={gym.gym_id}>
            <Link {...linkTo(gym)} className="block rounded-xl border border-border bg-surface p-4 shadow-sm active:bg-green-50">
              <span className="block font-semibold text-primary wrap-anywhere">{gym.gym_name}</span>
              <span className="mt-1 block text-sm text-muted wrap-anywhere">{gym.address}</span>
              <span className="mt-3 flex items-center justify-between gap-3 text-sm">
                <GymRating gym={gym} />
                {showDistance && <span>{distance(gym)}{gym.distance !== undefined && " away"}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
