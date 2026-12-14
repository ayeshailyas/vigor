import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";

import PublicLayout from "./layouts/PublicLayout";
import AccountLayout from "./layouts/AccountLayout";
import AdminLayout from "./layouts/AdminLayout";
import StaffLayout from "./layouts/StaffLayout";
import GuestOnly from "./components/GuestOnly";
import RequireOwnPassword from "./components/RequireOwnPassword";
import RequireRole from "./components/RequireRole";

import Home from "./pages/public/Home";
import Gyms from "./pages/public/Gyms";
import GymDetails from "./pages/public/GymDetails";
import CheckIn from "./pages/public/CheckIn";
import ForCities from "./pages/public/ForCities";
import NotFound from "./pages/public/NotFound";

import Dashboard from "./pages/admin/Dashboard";
import Onboarding from "./pages/admin/Onboarding";
import Billing from "./pages/admin/Billing";
import Plans from "./pages/admin/Plans";
import Municipalities from "./pages/admin/Municipalities";
import Municipality from "./pages/admin/Municipality";
import CheckinInstallation from "./pages/admin/CheckinInstallation";
import Admins from "./pages/admin/Admins";

import StaffOverview from "./pages/staff/Overview";
import StaffMaintenance from "./pages/staff/Maintenance";
import StaffGym from "./pages/staff/Gym";
import StaffGyms from "./pages/staff/Gyms";
import NewGym from "./pages/staff/NewGym";
import StaffSubscription from "./pages/staff/Subscription";
import StaffTeam from "./pages/staff/Team";

import Activity from "./pages/account/Activity";
import Requests from "./pages/account/Requests";
import Reviews from "./pages/account/Reviews";
import Settings from "./pages/account/Settings";

import ChoosePassword from "./pages/auth/ChoosePassword";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import AuthProvider from "./context/AuthProvider";
import LocationProvider from "./context/LocationProvider";

function App() {
  return (
    <AuthProvider>
      <LocationProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<RequireOwnPassword />}>

              {/* Public layout */}
              <Route element={<PublicLayout />}>
                <Route path="/gyms" element={<Gyms />} />
                <Route path="/gyms/:id" element={<GymDetails />} />
                {/* Where a gym's QR code leads */}
                <Route path="/gyms/:id/check-in" element={<CheckIn />} />
                <Route path="/for-cities" element={<ForCities />} />
                {/* Old links to the removed pricing page */}
                <Route path="/pricing" element={<Navigate to="/for-cities" replace />} />
                {/* Signed-out visitors only */}
                <Route element={<GuestOnly />}>
                  <Route path="/" element={<Home />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                </Route>

                {/* Anyone signed in */}
                <Route element={<RequireRole />}>
                  <Route path="/choose-password" element={<ChoosePassword />} />
                  <Route path="/account" element={<AccountLayout />}>
                    <Route index element={<Activity />} />
                    <Route path="reviews" element={<Reviews />} />
                    <Route path="requests" element={<Requests />} />
                    <Route path="settings" element={<Settings />} />
                  </Route>
                </Route>

                {/* Any other address */}
                <Route path="*" element={<NotFound />} />
              </Route>

              {/* Admin dashboard, admins only */}
              <Route element={<RequireRole role="Admin" />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<Dashboard />} />
                  <Route path="onboarding" element={<Onboarding />} />
                  <Route path="municipalities" element={<Municipalities />} />
                  <Route path="municipalities/:id" element={<Municipality />} />
                  <Route path="billing" element={<Billing />} />
                  <Route path="check-in" element={<CheckinInstallation />} />
                  <Route path="admins" element={<Admins />} />
                  <Route path="plans" element={<Plans />} />
                  <Route path="settings" element={<Settings />} />
                  {/* Old links to pages that were merged or removed */}
                  <Route path="requests" element={<Navigate to="/admin/onboarding" replace />} />
                  <Route path="subscriptions" element={<Navigate to="/admin/billing" replace />} />
                  <Route path="payments" element={<Navigate to="/admin/billing" replace />} />
                  <Route path="maintenance" element={<Navigate to="/admin" replace />} />
                  <Route path="check-in-codes" element={<Navigate to="/admin/check-in" replace />} />
                  <Route path="gyms" element={<Navigate to="/admin/check-in" replace />} />
                </Route>
              </Route>

              {/* Staff and manager dashboard, staff only */}
              <Route element={<RequireRole role="Staff" />}>
                <Route path="/staff" element={<StaffLayout />}>
                  <Route index element={<StaffOverview />} />
                  <Route path="maintenance" element={<StaffMaintenance />} />
                  <Route path="gyms" element={<StaffGyms />} />
                  <Route path="gyms/new" element={<NewGym />} />
                  <Route path="gyms/:id" element={<StaffGym />} />
                  <Route path="subscription" element={<StaffSubscription />} />
                  <Route path="team" element={<StaffTeam />} />
                  <Route path="settings" element={<Settings />} />
                </Route>
              </Route>

            </Route>
          </Routes>
        </BrowserRouter>
      </LocationProvider>
    </AuthProvider>
  );
}

export default App;
