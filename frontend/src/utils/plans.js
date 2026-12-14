// The most open gyms a plan allows, as text. null means no limit. A backend from
// before limits doesn't send one at all, so nothing is shown.
export function gymLimit(maxGyms) {
  if (maxGyms === undefined) return "";
  if (maxGyms === null) return "Unlimited gyms";
  return `Up to ${maxGyms} ${maxGyms === 1 ? "gym" : "gyms"}`;
}

// How many open gyms a city has, and whether its plan has room for another.
export function gymUsage(gyms, maxGyms) {
  const open = gyms.filter((gym) => gym.is_active).length;
  return {
    text: maxGyms ? `${open} of ${maxGyms} gyms open` : `${open} ${open === 1 ? "gym" : "gyms"} open`,
    isFull: Boolean(maxGyms) && open >= maxGyms,
  };
}
