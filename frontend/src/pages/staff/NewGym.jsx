import { useNavigate, useOutletContext } from "react-router-dom";
import Card from "../../components/Card";
import GymForm from "../../components/dashboard/GymForm";
import BackLink from "../../components/dashboard/BackLink";
import PageHeader from "../../components/dashboard/PageHeader";
import GymLimitNote from "../../components/staff/GymLimitNote";
import { gymUsage } from "../../utils/plans";

export default function NewGym() {
  const { data, reload } = useOutletContext();
  const navigate = useNavigate();
  const { entity, gyms, maxGyms } = data;

  // Its own page is where equipment is added.
  async function openGym(gym) {
    await reload();
    navigate(`/staff/gyms/${gym.gym_id}`, { replace: true });
  }

  return (
    <div>
      <BackLink to="/staff/gyms">All gyms</BackLink>
      <PageHeader title="Add a gym" description="It goes on the Explore Gyms map right away. You can add its equipment next." />
      {gymUsage(gyms, maxGyms).isFull ? <GymLimitNote maxGyms={maxGyms} /> : (
        <Card><GymForm entity={entity} gyms={gyms} onSaved={openGym} onCancel={() => navigate("/staff/gyms")} /></Card>
      )}
    </div>
  );
}
