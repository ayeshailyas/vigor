import { useState } from "react";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";

import PublicLayout from "./layouts/PublicLayout";
import AdminLayout from "./layouts/AdminLayout";
import StaffLayout from "./layouts/StaffLayout";
import GuestOnly from "./components/GuestOnly";
import RequireOwnPassword from "./components/RequireOwnPassword";
import RequireRole from "./components/RequireRole";

import Home from "./pages/public/Home";
import Gyms from "./pages/public/Gyms";
import GymDetails from "./pages/public/GymDetails";
import ForCities from "./pages/public/ForCities";

import Dashboard from "./pages/admin/Dashboard";
import PlanRequests from "./pages/admin/PlanRequests";
import Subscriptions from "./pages/admin/Subscriptions";
import Payments from "./pages/admin/Payments";
import Plans from "./pages/admin/Plans";
import Municipalities from "./pages/admin/Municipalities";
import AdminMaintenance from "./pages/admin/Maintenance";
import Admins from "./pages/admin/Admins";

import StaffOverview from "./pages/staff/Overview";
import StaffMaintenance from "./pages/staff/Maintenance";
import StaffGyms from "./pages/staff/Gyms";
import StaffSubscription from "./pages/staff/Subscription";
import StaffTeam from "./pages/staff/Team";

import Account from "./pages/auth/Account";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import { mockMaintenanceRequests } from "./data/mockMaintenanceRequests";
import { mockReviews } from "./data/mockReviews";
import { mockUsers } from "./data/mockUsers";
import AuthProvider from "./context/AuthProvider";
import LocationProvider from "./context/LocationProvider";

const demoMember = mockUsers[0];

function App() {
  const [requests, setRequests] = useState(mockMaintenanceRequests);
  const [reviews, setReviews] = useState(mockReviews);

  // One review per user per gym, matching the Reviews table's unique key.
  function addReview(review) {
    setReviews((current) => {
      if (current.some((item) => item.user_id === review.user_id && item.gym_id === review.gym_id)) return current;
      return [
        ...current,
        {
          ...review,
          review_id: Math.max(0, ...current.map((item) => item.review_id)) + 1,
          created_at: new Date().toISOString(),
        },
      ];
    });
  }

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
                <Route path="/" element={<Home reviews={reviews} />} />
                <Route path="/gyms" element={<Gyms />} />
                <Route path="/gyms/:id" element={<GymDetails requests={requests} onReport={submitRequest} reviews={reviews} onAddReview={addReview} />} />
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
                  <Route path="/account" element={<Account />} />
                </Route>
              </Route>

              {/* Admin dashboard, admins only */}
              <Route element={<RequireRole role="Admin" />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<Dashboard />} />
                  <Route path="requests" element={<PlanRequests />} />
                  <Route path="subscriptions" element={<Subscriptions />} />
                  <Route path="payments" element={<Payments />} />
                  <Route path="plans" element={<Plans />} />
                  <Route path="municipalities" element={<Municipalities />} />
                  <Route path="maintenance" element={<AdminMaintenance />} />
                  <Route path="admins" element={<Admins />} />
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
