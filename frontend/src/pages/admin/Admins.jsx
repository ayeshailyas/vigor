import { useOutletContext } from "react-router-dom";
import Card from "../../components/Card";
import AccountManager from "../../components/dashboard/AccountManager";
import PageHeader from "../../components/dashboard/PageHeader";

export default function Admins() {
  const { data, reload } = useOutletContext();

  return (
    <div>
      <PageHeader title="Admins" description="People on the Vigor team who can manage everything, including other admins." />
      <Card>
        <AccountManager title="Admin accounts" noun="admin" accounts={data.admins} path="/api/admins" reload={reload} />
      </Card>
    </div>
  );
}
