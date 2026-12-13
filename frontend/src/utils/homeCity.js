import { distanceInMiles, hasCoordinates } from "./distance";

// Where Vigor starts when it doesn't know where someone is: New York City.
export const HOME_CITY = { latitude: 40.73, longitude: -73.94 };
// Reaches all five boroughs.
const HOME_CITY_MILES = 25;

// The gyms in the home city, or all of them when none are there, such as when
// a search only matches gyms somewhere else.
export function homeCityGyms(gyms) {
  const local = gyms.filter((gym) => hasCoordinates(gym) && distanceInMiles(HOME_CITY, gym) <= HOME_CITY_MILES);
  return local.length > 0 ? local : gyms;
}
