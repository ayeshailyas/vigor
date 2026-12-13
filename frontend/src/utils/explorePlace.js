// Where someone is on Explore Gyms: { query, scrollY, listTop, map }. It lets
// the map and list keep their positions when they switch between them, and returns them to the same
// spot after opening a gym. Kept in memory only, so a page refresh forgets it.
// `map` is { center, zoom, moved, within, located }; see MapView in GymMap.jsx.
let place = {};

export function savePlace(changes) {
  place = { ...place, ...changes };
}

export function resetPlace() {
  place = {};
}

// The saved place, if it was for this same view and these filters.
export function getPlace(query) {
  return place.query === query ? place : null;
}

// How far the table of gyms is scrolled.
export function getListTop() {
  return place.listTop ?? 0;
}

export function getMapView() {
  return place.map ?? null;
}
