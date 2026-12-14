import { CreditCard, Dumbbell, LayoutDashboard, Users, Wrench } from "lucide-react";
import DashboardLayout from "./DashboardLayout";
import InactiveSubscriptionDialog from "../components/dashboard/InactiveSubscriptionDialog";
import { useAuth } from "../context/auth";
import { loadManagerData, loadStaffData } from "../services/dashboardData";

const links = [
  { to: "/staff", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/staff/maintenance", label: "Maintenance", icon: Wrench },
  { to: "/staff/gyms", label: "Gyms", icon: Dumbbell },
];
const managerLinks = [
  ...links,
  { to: "/staff/subscription", label: "Subscription", icon: CreditCard },
  { to: "/staff/team", label: "Team", icon: Users },
];

export default function StaffLayout() {
  const { user } = useAuth();
  return (
    <DashboardLayout
      title={user.is_manager ? "Manager dashboard" : "Staff dashboard"}
      groups={[{ links: user.is_manager ? managerLinks : links }]}
      load={user.is_manager ? loadManagerData : loadStaffData} LockedDialog={InactiveSubscriptionDialog}
      lockedTo={user.is_manager ? "/staff/subscription" : undefined}
    />
  );
}
