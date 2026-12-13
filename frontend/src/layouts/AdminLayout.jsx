import { Outlet, Link } from "react-router-dom";
import LogoutButton from "../components/LogoutButton";

export default function AdminLayout() {
  return (
    <div className="min-h-screen flex flex-col">

      <header className="bg-primary text-white px-6 py-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">Vigor Admin</h1>
        <LogoutButton className="border-white hover:bg-primary-hover" />
      </header>

      <div className="flex flex-1">

        <aside className="w-56 bg-surface border-r border-border p-6">
          <nav className="flex flex-col gap-4">

            <Link to="/admin">Dashboard</Link>

            <Link to="/">Back to Vigor</Link>

          </nav>
        </aside>

        <main className="flex-1 min-w-0">
          <Outlet />
        </main>

      </div>
    </div>
  );
}