import { useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import PublicLayout from "./layouts/PublicLayout";
import AdminLayout from "./layouts/AdminLayout";

import Home from "./pages/public/Home";
import Gyms from "./pages/public/Gyms";
import GymDetails from "./pages/public/GymDetails";
import Pricing from "./pages/public/Pricing";

import Dashboard from "./pages/admin/Dashboard";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import StaffPreview from "./pages/auth/StaffPreview";
import GuestOnly from "./components/GuestOnly";
import RequireRole from "./components/RequireRole";
import { mockMaintenanceRequests } from "./data/mockMaintenanceRequests";
import { mockReviews } from "./data/mockReviews";
import { mockUsers } from "./data/mockUsers";
import AuthProvider from "./context/AuthProvider";
import LocationProvider from "./context/LocationProvider";

const demoMember = mockUsers.find((user) => user.role === "Member");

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

  function resolveRequest(requestId) {
    const resolvedAt = new Date().toISOString();
    setRequests((current) => current.map((request) => (
      request.request_id === requestId && request.request_status === "Pending"
        ? { ...request, request_status: "Resolved", resolved_at: resolvedAt }
        : request
    )));
  }

  return (
    <AuthProvider>
      <LocationProvider>
        <BrowserRouter>
          <Routes>

            {/* Public layout */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Home reviews={reviews} />} />
              <Route path="/gyms" element={<Gyms />} />
              <Route path="/gyms/:id" element={<GymDetails requests={requests} onReport={submitRequest} reviews={reviews} onAddReview={addReview} />} />
              <Route path="/pricing" element={<Pricing />} />

              {/* Signed-out visitors only */}
              <Route element={<GuestOnly />}>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
              </Route>

              {/* Staff only */}
              <Route element={<RequireRole role="Staff" />}>
                <Route path="/preview/staff" element={<StaffPreview requests={requests} onResolve={resolveRequest} />} />
              </Route>
            </Route>

            {/* Admin layout, admins only */}
            <Route element={<RequireRole role="Admin" />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<Dashboard requests={requests} reviews={reviews} />} />
              </Route>
            </Route>

            {/* Fallback */}
            <Route path="*" element={<h1>404 - Page Not Found</h1>} />

          </Routes>
        </BrowserRouter>
      </LocationProvider>
    </AuthProvider>
  );
}

export default App;
