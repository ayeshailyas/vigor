import { Building2, ClipboardCheck, CreditCard, Dumbbell, LayoutDashboard, Tags, Users } from "lucide-react";
import DashboardLayout from "./DashboardLayout";
import { loadAdminData } from "../services/dashboardData";

const links = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/onboarding", label: "Onboarding", icon: ClipboardCheck },
  { to: "/admin/municipalities", label: "Municipalities", icon: Building2 },
  { to: "/admin/gyms", label: "Gyms", icon: Dumbbell },
  { to: "/admin/billing", label: "Billing", icon: CreditCard },
  { to: "/admin/admins", label: "Admins", icon: Users },
  { to: "/admin/plans", label: "Plans", icon: Tags },
];

export default function AdminLayout() {
  return <DashboardLayout title="Admin dashboard" links={links} load={loadAdminData} />;
}
