# Layouts and navigation

Every page belongs to one of three groups:

| Pages | For | Linked from |
|---|---|---|
| **Advertising:** Home, For Cities | Visitors | The visitor menu and footer. Home redirects anyone signed in to their start page; For Cities still opens by its address |
| **Public:** Explore Gyms, gym pages, check-in | Everyone | The main menu and footer |
| **Private:** account pages, dashboards | One role each | The member menu, or the dashboard's side menu |

## What each person sees

| | Layout | Main menu | Logo goes to |
|---|---|---|---|
| Visitor | `PublicLayout` | Home, Explore Gyms, For Cities, then Log in and Sign up | Home |
| Member | `PublicLayout` | Explore Gyms, My Activity, My Reviews, My Requests | Explore Gyms |
| Staff | `DashboardLayout` | Overview, Maintenance, Gyms. Managers also get Subscription and Team | Overview |
| Admin | `DashboardLayout` | Overview, Cities, Billing, and Vigor team groups | Overview |

- **Account menu:** Settings and Log out for everyone signed in (`AccountMenu`).
- **Dashboards** don't link to the public site. If staff or admins open a public page, its menu has Dashboard and Explore Gyms.
- **On phones**, the public menu is a row under the logo, and the dashboards have a button that opens the side menu.
- **With a temporary password**, people only get Log out until they replace it.
- **Footers:** the public one (`Footer`) lists the links that fit the person. Dashboards have a short one with a contact email. `contactEmail()` in `data/siteInfo.js` gives admins Vigor's HR address, and everyone else support.

Where login and logout lead is in [Authentication](authentication.md#route-access).

The side menu is titled Admin dashboard, Manager dashboard, or Staff dashboard. Managers are staff with `is_manager` set. See [Staff and manager dashboards](staff-dashboard.md).

## Adding a page

- **Member page:** add its route under `/account` in `App.jsx`, and its link to `data/memberLinks.js`, which the menu and footer share.
- **Dashboard page:** add its route in `App.jsx`, and its link in `AdminLayout` or `StaffLayout`.
- **Tab title:** `PageHeader` sets it from the heading. Other pages call `usePageTitle()`.
