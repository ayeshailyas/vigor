import { latLng, latLngBounds } from "leaflet";
import { distanceInMiles } from "./distance";
import { homeCityGyms } from "./homeCity";

const METERS_PER_MILE = 1609.344;
// Gyms farther than this don't count as nearby.
const NEARBY_MILES = 25;

const point = (place) => [Number(place.latitude), Number(place.longitude)];

export const milesToMeters = (miles) => Number(miles) * METERS_PER_MILE;

export function boundsOfAll(gyms) {
  return latLngBounds(gyms.map(point));
}

function nearbyGyms(gyms, coords) {
  return gyms
    .map((gym) => ({ gym, miles: distanceInMiles(coords, gym) }))
    .filter(({ miles }) => miles <= NEARBY_MILES)
    .sort((a, b) => a.miles - b.miles)
    .map(({ gym }) => gym);
}

// Where the map opens: the chosen distance, or else the gyms near the person, or else the gyms in New York City.
export function startingBounds(gyms, coords, within) {
  if (coords && within) return latLng(point(coords)).toBounds(milesToMeters(within) * 2);
  const nearby = coords ? nearbyGyms(gyms, coords) : [];
  return nearby.length > 0 ? boundsOfAll([coords, ...nearby]) : boundsOfAll(homeCityGyms(gyms));
}

// "Near me": the person and their three closest gyms, or about two miles around them if none are nearby.
export function nearMeBounds(gyms, coords) {
  const closest = nearbyGyms(gyms, coords).slice(0, 3);
  return closest.length > 0 ? boundsOfAll([coords, ...closest]) : latLng(point(coords)).toBounds(milesToMeters(4));
}
