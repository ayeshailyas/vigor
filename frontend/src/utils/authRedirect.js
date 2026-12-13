const landingPages = { Admin: "/admin", Staff: "/preview/staff", Member: "/gyms" };

export function landingPage(role) {
  return landingPages[role] ?? "/gyms";
}

// Router state for links to /login and /register. It remembers the whole
// location because gym pages keep their gym in the location's state.
export function loginState(location) {
  const onAuthPage = ["/login", "/register"].includes(location.pathname);
  return onAuthPage ? location.state : { from: location };
}

// Members return to the page they came from. Staff and admins have a fixed page.
export function afterLogin(user, state) {
  return user.role === "Member" && state?.from ? state.from : landingPage(user.role);
}
