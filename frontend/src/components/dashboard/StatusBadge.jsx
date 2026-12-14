const good = "bg-green-100 text-green-800";
const waiting = "bg-amber-100 text-amber-800";
const bad = "bg-red-100 text-red-800";
const info = "bg-blue-100 text-blue-800";
const neutral = "bg-gray-100 text-gray-700";

const styles = {
  // Maintenance requests
  Pending: waiting,
  "In Progress": info,
  Resolved: good,
  Rejected: bad,
  Cancelled: neutral,
  // Plan requests
  New: info,
  Approved: good,
  Declined: neutral,
  // Gyms
  Open: good,
  Closed: neutral,
  // Subscriptions
  Active: good,
  Suspended: bad,
  Expired: neutral,
  Inactive: neutral,
  "Setting up": waiting,
  // Payments
  Successful: good,
  Overdue: bad,
  Failed: bad,
  Refunded: neutral,
  // Equipment condition
  Good: good,
  Fair: info,
  Poor: waiting,
  "Needs Repair": bad,
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[status] ?? neutral}`}>
      {status}
    </span>
  );
}
