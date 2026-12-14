// Placeholder contact details: replace with Vigor's real ones before launch.
export const siteInfo = {
  email: "support@vigor.example",
  // For admins, who work at Vigor.
  adminEmail: "hr@vigor.example",
  // Deliberately invalid (no US area code starts with 0) until there's a real number.
  phone: "(012) 345-6789",
  phoneHref: "tel:+10123456789",
  city: "New York, NY",
};

export function contactEmail(user) {
  return user?.role === "Admin" ? siteInfo.adminEmail : siteInfo.email;
}
