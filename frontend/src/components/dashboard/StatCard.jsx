import { Link } from "react-router-dom";
import Card from "../Card";

export default function StatCard({ label, value, note, to }) {
  return (
    <Card className="relative transition-colors has-[a]:hover:border-primary">
      <p className="text-sm text-muted">
        {to ? <Link to={to} className="after:absolute after:inset-0">{label}</Link> : label}
      </p>
      <p className="mt-2 text-3xl font-bold text-primary">{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </Card>
  );
}
