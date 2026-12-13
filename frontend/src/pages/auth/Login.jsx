import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import Input from "../../components/Input";
import { dashboardPath, useAuth } from "../../context/auth";
import { mockUsers } from "../../data/mockUsers";

const demoMembers = mockUsers;

// Accounts from database/scripts/seed.sql. Only offered while developing, so
// the deployed site never shows them.
const seedAccounts = import.meta.env.DEV ? {
  password: "VigorDev123!",
  users: [
    { label: "Admin", email: "avery.quinn@vigor.example" },
    { label: "Employee, Rivermark", email: "priya.shah@rivermark.example" },
    { label: "Employee, Cedar Hollow", email: "luis.ortega@cedarhollow.example" },
    { label: "Member", email: "maya.chen@example.com" },
  ],
} : null;

// Go back to the page that asked for a login, unless it's another role's dashboard.
function nextPage(user, from) {
  const home = dashboardPath(user);
  const isDashboard = /^\/(admin|staff)(\/|$)/.test(from ?? "");
  if (from && (!isDashboard || (home && from.startsWith(home)))) return from;
  return home ?? "/gyms";
}

export default function Login() {
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();

  async function signIn(email, password) {
    setBusy(true);
    setNotice("");
    try {
      const user = await login(email, password);
      navigate(nextPage(user, state?.from), { replace: true });
    } catch (error) {
      setNotice(error.status ? error.message : "Couldn't reach the server. Check that the backend is running.");
      setBusy(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    const { email, password } = event.currentTarget.elements;
    signIn(email.value, password.value);
  }

  return (
    <section className="mx-auto grid max-w-4xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:py-16">
      <Card className="sm:p-8">
        <h1 className="text-3xl font-bold text-primary">Log in to Vigor</h1>
        <p className="mt-2 text-sm text-muted">Members, city employees, and admins all log in here.</p>
        <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
          <Input label="Email" name="email" type="email" autoComplete="username" required />
          <Input label="Password" name="password" type="password" autoComplete="current-password" required />
          <Button type="submit" disabled={busy}>{busy ? "Logging in…" : "Log in"}</Button>
          {notice && <p role="alert" className="text-sm text-danger">{notice}</p>}
        </form>
        <div className="mt-6 border-t border-border pt-5">
          <Link to="/register" className="text-sm font-semibold text-primary underline hover:text-primary-hover">
            First time using Vigor?
          </Link>
        </div>
      </Card>

      <div className="grid content-start gap-6">
        {seedAccounts && (
          <Card>
            <h2 className="text-xl font-bold text-primary">Test accounts</h2>
            <p className="mt-2 text-sm text-muted">From the seed data. Only shown while developing, and needs the backend running.</p>
            <ul className="mt-4 grid gap-2">
              {seedAccounts.users.map(({ label, email }) => (
                <li key={email}>
                  <button
                    type="button" disabled={busy} onClick={() => signIn(email, seedAccounts.password)}
                    className="w-full rounded-lg border border-border px-4 py-2.5 text-left hover:bg-green-50 disabled:opacity-50"
                  >
                    <span className="block font-medium text-primary">{label}</span>
                    <span className="block text-xs text-muted">{email}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        )}
        <Card>
          <h2 className="text-xl font-bold text-primary">Demo members</h2>
          <p className="mt-2 text-sm text-muted">Any password works.</p>
          <ul className="mt-3 grid gap-1 text-sm text-muted">
            {demoMembers.map((user) => (
              <li key={user.user_id}>{user.email}</li>
            ))}
          </ul>
        </Card>
      </div>
    </section>
  );
}
