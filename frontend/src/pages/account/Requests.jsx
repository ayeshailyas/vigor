import { Link, useOutletContext } from "react-router-dom";
import Card from "../../components/Card";
import PageHeader from "../../components/dashboard/PageHeader";
import RequestList from "../../components/requests/RequestList";

export default function Requests() {
  const { data, reload } = useOutletContext();
  const { requests } = data;

  return (
    <>
      <PageHeader title="Maintenance requests" description="Problems you've reported, and what the city is doing about them." />
      {requests.length === 0 ? (
        <Card>
          <p className="text-muted">
            You haven't reported anything. To report broken equipment, open the gym's page and choose "Report a problem".{" "}
            <Link to="/gyms" className="font-semibold text-primary underline">Explore gyms</Link>
          </p>
        </Card>
      ) : (
        <RequestList
          requests={requests} isOwn={() => true} canUpdate={(request) => request.is_active !== 0 && request.takes_reports !== 0} showGym onChange={reload}
        />
      )}
    </>
  );
}
