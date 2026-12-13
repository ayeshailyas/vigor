import { useOutletContext } from "react-router-dom";
import MaintenanceTable from "../../components/dashboard/MaintenanceTable";
import PageHeader from "../../components/dashboard/PageHeader";

export default function Maintenance() {
  const { data } = useOutletContext();

  return (
    <div>
      <PageHeader title="Maintenance" description="Reports from every municipality. Each city's employees update their own." />
      <MaintenanceTable requests={data.requests} groupBy="entity_name" groupLabel="Municipality" />
    </div>
  );
}
