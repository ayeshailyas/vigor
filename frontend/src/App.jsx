import { useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import PublicLayout from "./layouts/PublicLayout";
import AdminLayout from "./layouts/AdminLayout";

import Home from "./pages/public/Home";
import Gyms from "./pages/public/Gyms";
import GymDetails from "./pages/public/GymDetails";

import Dashboard from "./pages/admin/Dashboard";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import RolePreview from "./pages/auth/RolePreview";
import { mockMaintenanceRequests } from "./data/mockMaintenanceRequests";
import { mockUsers } from "./data/mockUsers";

const demoMember = mockUsers.find((user) => user.role === "Member");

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

  function resolveRequest(requestId) {
    const resolvedAt = new Date().toISOString();
    setRequests((current) => current.map((request) => (
      request.request_id === requestId && request.request_status === "Pending"
        ? { ...request, request_status: "Resolved", resolved_at: resolvedAt }
        : request
    )));
  }

  return (
    <BrowserRouter>
      <Routes>

        {/* Public layout */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/gyms" element={<Gyms />} />
          <Route path="/gyms/:id" element={<GymDetails requests={requests} onReport={submitRequest} />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/preview/:role" element={<RolePreview requests={requests} onResolve={resolveRequest} />} />
        </Route>

        {/* Admin layout */}
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Dashboard />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<h1>404 - Page Not Found</h1>} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
