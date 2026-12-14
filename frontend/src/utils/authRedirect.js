import { dashboardPath } from "../context/auth";

export function landingPage(user) {
  return dashboardPath(user) ?? "/gyms";
}

// Router state for links to /login and /register. It remembers the whole
// location because gym pages keep their gym in the location's state.
export function loginState(location) {
  const onAuthPage = ["/login", "/register"].includes(location.pathname);
  return onAuthPage ? location.state : { from: location };
}

// Which pages each role returns to after logging in, including everything under them.
const returnsTo = { Member: ["/gyms", "/account"], Staff: ["/staff"], Admin: ["/admin"] };

// Back to the page they came from if it's one of theirs, or else their landing page.
// `location` is the login or signup page. Members who log in from Home go to their
// activity; new ones don't have any yet, so signing up still leads to Explore Gyms.
export function afterLogin(user, { pathname, state }) {
  const from = state?.from;
  if (user.role === "Member" && pathname === "/login" && from?.pathname === "/") return "/account";
  const isTheirs = from && returnsTo[user.role].some((path) => from.pathname === path || from.pathname.startsWith(`${path}/`));
  return isTheirs ? from : landingPage(user);
}
