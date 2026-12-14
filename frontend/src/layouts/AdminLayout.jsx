import { Building2, ClipboardCheck, CreditCard, LayoutDashboard, QrCode, Tags, Users } from "lucide-react";
import DashboardLayout from "./DashboardLayout";
import { loadAdminData } from "../services/dashboardData";
import { attentionCounts } from "../utils/attention";

const groups = [
  { links: [{ to: "/admin", label: "Overview", icon: LayoutDashboard, end: true }] },
  {
    label: "Cities",
    links: [
      { to: "/admin/onboarding", label: "Onboarding", icon: ClipboardCheck },
      { to: "/admin/municipalities", label: "Municipalities", icon: Building2 },
      { to: "/admin/check-in", label: "Check-in installation", icon: QrCode },
    ],
  },
  {
    label: "Billing",
    links: [
      { to: "/admin/billing", label: "Billing", icon: CreditCard },
      { to: "/admin/plans", label: "Plans", icon: Tags },
    ],
  },
  { label: "Vigor team", links: [{ to: "/admin/admins", label: "Admins", icon: Users }] },
];

export default function AdminLayout() {
  return <DashboardLayout title="Admin dashboard" groups={groups} load={loadAdminData} getCounts={attentionCounts} />;
}
