import { Navigate } from "react-router-dom";
import Card from "../../components/Card";
import PasswordForm from "../../components/PasswordForm";
import { useAuth } from "../../context/auth";
import { landingPage } from "../../utils/authRedirect";
import { usePageTitle } from "../../utils/usePageTitle";

// Where people with a temporary password stay until they replace it.
export default function ChoosePassword() {
  usePageTitle("Choose your password");
  const { user } = useAuth();
  if (!user.must_change_password) return <Navigate to={landingPage(user)} replace />;

  return (
    <section className="mx-auto max-w-xl px-4 py-10 sm:px-6 lg:py-16">
      <Card className="sm:p-8">
        <h1 className="text-3xl font-bold text-primary">Choose your password</h1>
        <p className="mb-6 mt-2 text-muted">
          Welcome, {user.first_name}. Replace your temporary password with one only you know to finish setting up your account.
        </p>
        <PasswordForm />
      </Card>
    </section>
  );
}
