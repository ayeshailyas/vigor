import { useState } from "react";
import { Link } from "react-router-dom";
import Button from "../../components/Button";
import Card from "../../components/Card";
import Input from "../../components/Input";

export default function Register() {
  const [notice, setNotice] = useState("");

  function handleSubmit(event) {
    event.preventDefault();
    event.currentTarget.elements.password.value = "";
    setNotice("Member registration will be available when Vigor connects to its account service.");
  }

  return (
    <section className="mx-auto max-w-xl px-4 py-10 sm:px-6 lg:py-16">
      <Card className="sm:p-8">
        <h1 className="text-3xl font-bold text-primary">Create a member account</h1>
        <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="First name" name="first_name" autoComplete="given-name" required />
            <Input label="Last name" name="last_name" autoComplete="family-name" required />
          </div>
          <Input label="Email" name="email" type="email" autoComplete="email" required />
          <Input label="Password" name="password" type="password" autoComplete="new-password" required />
          <Button type="submit">Create account</Button>
          {notice && <p role="status" className="text-sm text-muted">{notice}</p>}
        </form>
        <p className="mt-6 border-t border-border pt-5 text-sm text-muted">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-primary underline">Log in</Link>
        </p>
        <p className="mt-2 text-sm text-muted">
          Signing up for a city or parks department?{" "}
          <Link to="/for-cities" className="font-semibold text-primary underline">See Vigor for cities</Link>
        </p>
      </Card>
    </section>
  );
}
