const EARTH_RADIUS_MILES = 3958.8;

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

// Straight-line (great-circle) distance in miles between two { latitude, longitude } points.
export function distanceInMiles(from, to) {
  const dLat = toRadians(to.latitude - from.latitude);
  const dLng = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) * Math.cos(toRadians(to.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.sqrt(a));
}

export function formatDistance(miles) {
  if (miles < 0.1) return "Under 0.1 mi";
  if (miles < 10) return `${miles.toFixed(1)} mi`;
  return `${Math.round(miles).toLocaleString()} mi`;
}

// Returns the gyms closest-first, each with a `distance` in miles.
export function sortByDistance(gyms, coords) {
  return gyms
    .map((gym) => ({ ...gym, distance: distanceInMiles(coords, gym) }))
    .sort((a, b) => a.distance - b.distance);
}

// Some gyms don't have a position yet.
export function hasCoordinates(gym) {
  return [[gym.latitude, 90], [gym.longitude, 180]].every(([value, limit]) => (
    value !== null && value !== undefined && value !== ""
    && Number.isFinite(Number(value)) && Math.abs(value) <= limit
  ));
}

// Opens Google Maps, which starts from the person's own location and lets them
// pick walking, transit, or driving. We only send it the gym's position.
export function directionsUrl(gym) {
  const destination = hasCoordinates(gym) ? `${gym.latitude},${gym.longitude}` : `${gym.gym_name}, ${gym.address}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}
