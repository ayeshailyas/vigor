import { useState } from "react";
import Button from "../Button";
import Dialog from "./Dialog";
import { useAuth } from "../../context/auth";

const reasons = {
  Pending: "It opens when Vigor receives your first payment.",
  Expired: "It opens again when Vigor receives your next payment.",
};

// Shown when someone logs in while their municipality has no open subscription.
// Managers can go on to the subscription page. Other staff can only log out.
export default function InactiveSubscriptionDialog({ data }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(true);
  if (!open) return null;

  const close = () => (user.is_manager ? setOpen(false) : logout());

  return (
    <Dialog title="Subscription inactive" onClose={close}>
      <p>
        {data.entity.entity_name}'s Vigor subscription is currently inactive, so your dashboard is closed.
      </p>
      <p className="mt-3">
        {user.is_manager
          ? `${reasons[data.current?.subscription_status] ?? "Contact Vigor to start again."} You can still see your plan and payments.`
          : "Please contact your municipality for help."}
      </p>
      <div className="mt-6 flex justify-end gap-3">
        <Button variant={user.is_manager ? "outline" : "primary"} onClick={logout}>Log out</Button>
        {Boolean(user.is_manager) && <Button onClick={close}>View subscription</Button>}
      </div>
    </Dialog>
  );
}
