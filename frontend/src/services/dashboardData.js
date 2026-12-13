import { api } from "./api";

// The backend has a small database connection pool, so per-item requests go
// out a few at a time.
const BATCH_SIZE = 4;

async function forEachItem(items, load) {
  const results = [];
  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    results.push(...await Promise.all(items.slice(i, i + BATCH_SIZE).map(load)));
  }
  return results;
}

// The subscription that matters today: one Active at most, else one waiting on something.
function currentSubscription(subscriptions) {
  return ["Active", "Suspended", "Pending"]
    .map((status) => subscriptions.find((item) => item.subscription_status === status))
    .find(Boolean) ?? null;
}

function withEquipmentNames(requests, equipmentTypes) {
  const names = new Map(equipmentTypes.map((type) => [type.equipment_type_id, type.equipment_name]));
  return requests.map((request) => ({
    ...request,
    equipment_name: names.get(request.equipment_type_id) ?? "Not specified",
  }));
}

export async function loadAdminData() {
  const [entityList, plans, paymentList, admins, planRequests] = await Promise.all([
    api.get("/api/municipal-entities"),
    api.get("/api/subscription-plans"),
    api.get("/api/payments"),
    api.get("/api/admins"),
    // null when a database doesn't have the PlanRequests table yet (migration 005),
    // so the rest of the dashboard still works.
    api.get("/api/plan-requests").catch(() => null),
  ]);

  const paths = entityList.flatMap(({ entity_id: id }) => [
    `/api/municipal-entities/${id}/subscriptions`,
    `/api/municipal-entities/${id}/staff`,
    `/api/municipal-entities/${id}/gyms`,
  ]);
  const results = await forEachItem(paths, (path) => api.get(path));

  const entities = entityList.map((entity, index) => {
    const [subscriptions, staff, gyms] = results.slice(index * 3, index * 3 + 3);
    return {
      ...entity,
      subscriptions,
      staff,
      gyms,
      current: currentSubscription(subscriptions),
    };
  });

  const subscriptions = entities.flatMap((entity) => entity.subscriptions);
  const payments = paymentList.map((payment) => {
    const subscription = subscriptions.find((item) => item.subscription_id === payment.subscription_id);
    return {
      ...payment,
      entity_id: subscription?.entity_id,
      entity_name: subscription?.entity_name ?? "Inactive municipality",
      plan_name: subscription?.plan_name ?? "—",
      subscription_status: subscription?.subscription_status,
    };
  });

  return {
    admins,
    entities,
    planRequests,
    plans,
    subscriptions,
    payments,
  };
}

export async function loadStaffData(entityId) {
  const base = `/api/municipal-entities/${entityId}`;
  const [entity, subscriptions, payments] = await Promise.all([
    api.get(base),
    api.get(`${base}/subscriptions`),
    api.get(`${base}/payments`),
  ]);
  const billing = { entity, subscriptions, payments, current: currentSubscription(subscriptions) };
  // Without an active subscription, managers only see the subscription page and
  // other employees see nothing.
  // This is only on screen: the backend still accepts their requests.
  if (billing.current?.subscription_status !== "Active") return { ...billing, locked: true };

  const [gymList, requests, staff, equipmentTypes] = await Promise.all([
    api.get(`${base}/gyms`),
    api.get(`${base}/maintenance-requests`),
    api.get(`${base}/staff`),
    api.get("/api/equipment-types"),
  ]);
  const inventories = await forEachItem(gymList, (gym) => api.get(`/api/gyms/${gym.gym_id}/inventory`));

  return {
    ...billing,
    staff,
    equipmentTypes,
    gyms: gymList.map((gym, index) => ({ ...gym, inventory: inventories[index] })),
    requests: withEquipmentNames(requests, equipmentTypes),
  };
}
