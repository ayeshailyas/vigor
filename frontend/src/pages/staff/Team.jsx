import { Navigate, useOutletContext } from "react-router-dom";
import Card from "../../components/Card";
import AccountManager from "../../components/dashboard/AccountManager";
import PageHeader from "../../components/dashboard/PageHeader";
import { useAuth } from "../../context/auth";

export default function Team() {
  const { data, reload } = useOutletContext();
  const { user } = useAuth();

  if (!user.is_manager) return <Navigate to="/staff" replace />;

  return (
    <div>
      <PageHeader title="Team" description={`Employee accounts for ${data.entity.entity_name}.`} />
      <Card>
        <AccountManager
          title="Employees" noun="employee" accounts={data.staff} canHaveManagers
          path={`/api/municipal-entities/${data.entity.entity_id}/staff`} reload={reload}
        />
      </Card>
    </div>
  );
}
