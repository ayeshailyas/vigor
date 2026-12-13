import { CreditCard, Dumbbell, LayoutDashboard, Wrench } from "lucide-react";
import DashboardLayout from "./DashboardLayout";
import { loadStaffData } from "../services/dashboardData";

const links = [
  { to: "/staff", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/staff/maintenance", label: "Maintenance", icon: Wrench },
  { to: "/staff/gyms", label: "Gyms & equipment", icon: Dumbbell },
  { to: "/staff/subscription", label: "Subscription", icon: CreditCard },
];

export default function StaffLayout() {
  return <DashboardLayout title="Employee dashboard" links={links} load={loadStaffData} />;
}
