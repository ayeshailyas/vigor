import { Building2, CreditCard, Inbox, LayoutDashboard, QrCode, Receipt, Tags, Users, Wrench } from "lucide-react";
import DashboardLayout from "./DashboardLayout";
import { loadAdminData } from "../services/dashboardData";

const links = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/requests", label: "Plan requests", icon: Inbox },
  { to: "/admin/subscriptions", label: "Subscriptions", icon: CreditCard },
  { to: "/admin/payments", label: "Payments", icon: Receipt },
  { to: "/admin/plans", label: "Plans", icon: Tags },
  { to: "/admin/municipalities", label: "Municipalities", icon: Building2 },
  { to: "/admin/check-in-codes", label: "Check-in codes", icon: QrCode },
  { to: "/admin/maintenance", label: "Maintenance", icon: Wrench },
  { to: "/admin/admins", label: "Admins", icon: Users },
];

export default function AdminLayout() {
  return <DashboardLayout title="Admin dashboard" links={links} load={loadAdminData} />;
}
