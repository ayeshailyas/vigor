import StatCard from "../../components/admin/StatCard";
import MaintenanceTable from "../../components/admin/MaintenanceTable";
import GymOverview from "../../components/admin/GymOverview";
import RecentActivity from "../../components/admin/RecentActivity";
import { mockGyms } from "../../data/mockGyms";
import { isOpen } from "../../utils/adminData";

export default function Dashboard({ requests, reviews }) {
  const now = new Date();
  const openReports = requests.filter(isOpen).length;
  const resolvedThisMonth = requests.filter((request) => {
    if (!request.resolved_at) return false;
    const resolved = new Date(request.resolved_at);
    return resolved.getMonth() === now.getMonth() && resolved.getFullYear() === now.getFullYear();
  }).length;
  const averageRating = reviews.length
    ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1)
    : "—";

  return (
    <div className="space-y-6 p-6 lg:p-8">
      <div>
        <h1 className="text-3xl font-bold text-primary">Admin dashboard</h1>
        <p className="mt-1 text-muted">Overview of gyms, maintenance reports, and reviews.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Outdoor gyms" value={mockGyms.length} />
        <StatCard label="Open reports" value={openReports} note="Pending or in progress" />
        <StatCard label="Resolved this month" value={resolvedThisMonth} />
        <StatCard label="Average rating" value={averageRating} note={`${reviews.length} reviews`} />
      </div>

      <MaintenanceTable requests={requests} />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <GymOverview requests={requests} reviews={reviews} />
        </div>
        <RecentActivity requests={requests} reviews={reviews} />
      </div>
    </div>
  );
}