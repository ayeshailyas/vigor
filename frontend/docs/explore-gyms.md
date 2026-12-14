# Explore gyms

`pages/public/Gyms.jsx` loads the gyms and works out the results. `GymFilters`, `GymMap`, and `GymList` in `components/gyms/` display them. Both views show the same results.

Choices are kept in the URL, so the back button and shared links work:

| Parameter | Values |
|---|---|
| `search` | Part of a gym's name |
| `equipment` | `equipment_type_id`s separated by commas, such as `1,8`. Shows gyms that have all of them |
| `rating` | Minimum average: `3`, `4`, or `5`. Hides gyms without reviews |
| `within` | Miles: `1`, `3`, `5`, `10`, or `25`. Hides gyms without coordinates |
| `view` | `list`. The map is the default |
| `sort` | `rating` or `distance`, for the list. Distance is the default |
| `order` | `reverse`, for the list. Only counts with a matching `sort`. Without it, the closest or highest-rated gyms come first. Gyms with no distance or reviews stay last either way |

Filtering happens in the browser, except equipment, which asks `GET /api/gyms?equipment_type_id=` once for each type.

## Rules

**Filters**

- Filters combine: a gym has to match all of them, including every type of equipment picked.
- Filters, view, and sort each change only when the person changes them. Map and List always show the same results.
- A distance without a location is paused, not removed. Its tag says so, and it applies once the location is on.

**Sort** (list only)

- Closest first with a location, highest rated first without one. Choosing Rating keeps Rating, whatever happens to the location.
- Reversing belongs to one sort. Changing the sort starts in its usual direction.
- Gyms with no distance or no reviews stay last in both directions.

**List position**

On wide screens the table is as tall as the map and scrolls inside its box, so switching views doesn't move the page. Changing the results or their order returns it to the top. On phones the cards scroll with the page.

**Map position**

The map belongs to the person once they've moved it. Equipment, rating, name, and clearing filters change the pins but never the position. If that leaves no results in view, the map says so and offers "Show them". The map moves only when:

| Action | Where it goes |
|---|---|
| Opening the page | The chosen distance, or else results within 25 miles, or else results in New York City, or else every result |
| Choosing a distance | Fits its circle. Removing the distance stays put |
| Location turns on | Same as opening, unless the person has moved the map. Turning it off stays put |
| Near me | The person and their three closest results |
| Show all | Every result |

**Leaving and returning**

| Action | Filters, sort, view | Map position and scroll |
|---|---|---|
| Switch between Map and List | Kept | Map and table positions kept |
| Open a gym, then go back | Kept | Kept |
| Refresh, or open a shared link | Kept, from the URL | Start fresh |
| Choose Explore Gyms in the menu | Start fresh | Start fresh |

`utils/explorePlace.js` holds the map position and scroll. `MapView` in `GymMap.jsx` decides when the map moves.

## The map

- **Grouped pins:** `GymClusters` wraps `leaflet.markercluster`, which merges pins that would overlap into numbered circles.
- **Bounds:** `utils/mapViews.js` works out what each action in the rules above should fit.
- **Buttons:** "Near me" shows the person and their three closest gyms. It's disabled while their location is off. "Show all" fits every result.
- **Distance circle:** drawn around the person when `within` is set.
- **Full screen:** the map fills the browser window, and Escape closes it. It doesn't use the browser's Fullscreen API, which iPhones have limited support for.
- **Scrolling:** the page scrolls past the map. Zooming with the wheel needs Ctrl or ⌘, and touchscreens need two fingers to move the map. Neither applies in full screen.

## Location

Distances are straight lines in miles, measured in the browser. Vigor never sends the person's position anywhere, though the map pictures it requests from OpenStreetMap show which area is on screen.

`LocationInfo`, the "How we use your location" link, explains this beside every location control. Update it if the way we use location changes.

Without a location, the list sorts by rating, the distance choices are disabled, and `within` is ignored with a note. `DistanceNote` explains why and what to do for each case: not shared, blocked, not found, not supported, or not on a secure page. Browsers only share location with `https://` pages and `localhost`, so it won't work from a phone that opens the dev server over `http://`. Results re-sort as soon as a location arrives.

**Stop using my location** clears the position, and Vigor won't look it up again until the person chooses "Use my location". No other button turns it back on. A web page can't take back the browser's own permission; people do that in their browser settings.

**Get directions** on a gym's page opens Google Maps with only the gym's position. People compare walking, transit, and driving times there. Showing those times in Vigor would need a routing service, and would mean sending it people's locations.
