import { useState } from "react";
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

import Dashboard from "./pages/admin/Dashboard";
import Onboarding from "./pages/admin/Onboarding";
import Billing from "./pages/admin/Billing";
import Plans from "./pages/admin/Plans";
import Municipalities from "./pages/admin/Municipalities";
import AdminGyms from "./pages/admin/Gyms";
import Admins from "./pages/admin/Admins";

import StaffOverview from "./pages/staff/Overview";
import StaffMaintenance from "./pages/staff/Maintenance";
import StaffGyms from "./pages/staff/Gyms";
import StaffSubscription from "./pages/staff/Subscription";
import StaffTeam from "./pages/staff/Team";

import Activity from "./pages/account/Activity";
import Requests from "./pages/account/Requests";
import Reviews from "./pages/account/Reviews";
import Settings from "./pages/account/Settings";

import ChoosePassword from "./pages/auth/ChoosePassword";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import { mockMaintenanceRequests } from "./data/mockMaintenanceRequests";
import { mockUsers } from "./data/mockUsers";
import AuthProvider from "./context/AuthProvider";
import LocationProvider from "./context/LocationProvider";

const demoMember = mockUsers[0];

function App() {
  const [requests, setRequests] = useState(mockMaintenanceRequests);

  function submitRequest(report) {
    const submittedAt = new Date().toISOString();
    setRequests((current) => [
      {
        ...report,
        request_id: Math.max(0, ...current.map((request) => request.request_id)) + 1,
        user_id: demoMember.user_id,
        request_status: "Pending",
        submitted_at: submittedAt,
        resolved_at: null,
      },
      ...current,
    ]);
  }

  return (
    <AuthProvider>
      <LocationProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<RequireOwnPassword />}>

              {/* Public layout */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/gyms" element={<Gyms />} />
                <Route path="/gyms/:id" element={<GymDetails requests={requests} onReport={submitRequest} />} />
                {/* Where a gym's QR code leads */}
                <Route path="/gyms/:id/check-in" element={<CheckIn />} />
                <Route path="/for-cities" element={<ForCities />} />
                {/* Old links to the removed pricing page */}
                <Route path="/pricing" element={<Navigate to="/for-cities" replace />} />
                {/* Signed-out visitors only */}
                <Route element={<GuestOnly />}>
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
              </Route>

              {/* Admin dashboard, admins only */}
              <Route element={<RequireRole role="Admin" />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<Dashboard />} />
                  <Route path="onboarding" element={<Onboarding />} />
                  <Route path="municipalities" element={<Municipalities />} />
                  <Route path="billing" element={<Billing />} />
                  <Route path="gyms" element={<AdminGyms />} />
                  <Route path="admins" element={<Admins />} />
                  <Route path="plans" element={<Plans />} />
                  {/* Old links to pages that were merged or removed */}
                  <Route path="requests" element={<Navigate to="/admin/onboarding" replace />} />
                  <Route path="subscriptions" element={<Navigate to="/admin/billing" replace />} />
                  <Route path="payments" element={<Navigate to="/admin/billing" replace />} />
                  <Route path="maintenance" element={<Navigate to="/admin" replace />} />
                  <Route path="check-in-codes" element={<Navigate to="/admin/gyms" replace />} />
                </Route>
              </Route>

              {/* Employee dashboard, staff only */}
              <Route element={<RequireRole role="Staff" />}>
                <Route path="/staff" element={<StaffLayout />}>
                  <Route index element={<StaffOverview />} />
                  <Route path="maintenance" element={<StaffMaintenance />} />
                  <Route path="gyms" element={<StaffGyms />} />
                  <Route path="subscription" element={<StaffSubscription />} />
                  <Route path="team" element={<StaffTeam />} />
                </Route>
              </Route>

              {/* Fallback */}
              <Route path="*" element={<h1>404 - Page Not Found</h1>} />

            </Route>
          </Routes>
        </BrowserRouter>
      </LocationProvider>
    </AuthProvider>
  );
}

export default App;
