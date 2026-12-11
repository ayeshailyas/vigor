import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import Input from "../../components/Input";
import { useAuth } from "../../context/auth";
import { getPlan } from "../../data/mockPlans";
import { mockUsers } from "../../data/mockUsers";

const previewUsers = [...new Map(mockUsers.map((user) => [user.role, user])).values()];
const demoMembers = mockUsers.filter((user) => user.role === "Member");

export default function Login() {
  const [notice, setNotice] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();

  function handleSubmit(event) {
    event.preventDefault();
    const { email, password } = event.currentTarget.elements;
    // Demo sign-in: any password works for the sample accounts below.
    if (login(email.value)) {
      navigate(state?.from ?? "/gyms", { replace: true });
      return;
    }
    password.value = "";
    setNotice("No account matches that email. Try one of the demo accounts below.");
  }

  return (
    <section className="mx-auto grid max-w-4xl gap-6 px-4 py-10 sm:px-6 lg:grid-cols-2 lg:py-16">
      <Card className="sm:p-8">
        <h1 className="text-3xl font-bold text-primary">Log in to Vigor</h1>
        <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
          <Input label="Email" name="email" type="email" autoComplete="username" required />
          <Input label="Password" name="password" type="password" autoComplete="current-password" required />
          <Button type="submit">Log in</Button>
          {notice && <p role="status" className="text-sm text-danger">{notice}</p>}
        </form>
        <div className="mt-5 rounded-lg bg-background p-4 text-sm">
          <p className="font-medium">Demo accounts (any password)</p>
          <ul className="mt-2 grid gap-1 text-muted">
            {demoMembers.map((user) => (
              <li key={user.user_id}>
                {user.email} · <span className="text-text">{getPlan(user.plan_id).name} plan</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-6 border-t border-border pt-5">
          <Link to="/register" className="text-sm font-semibold text-primary underline hover:text-primary-hover">
            First time using Vigor?
          </Link>
        </div>
      </Card>

      <Card className="self-start sm:p-8">
        <h2 className="text-xl font-bold text-primary">Preview a user role</h2>
        <p className="mt-2 text-sm text-muted">Explore with sample accounts. No password required.</p>
        <ul className="mt-5 grid gap-2">
          {previewUsers.map(({ role }) => (
            <li key={role}>
              <Link
                to={`/preview/${role.toLowerCase()}`}
                className="block rounded-lg border border-border px-4 py-3 font-medium text-primary hover:bg-green-50"
              >
                Preview as {role}
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}
