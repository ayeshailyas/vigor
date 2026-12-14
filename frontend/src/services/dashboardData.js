import { api } from "./api";
import { currentSubscription } from "../utils/billing";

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

// What all staff see. Once the paid time has run out it's only `locked`.
// This is only on screen: the backend still accepts their requests.
export async function loadStaffData(entityId) {
  const base = `/api/municipal-entities/${entityId}`;
  const [entity, access] = await Promise.all([api.get(base), api.get(`${base}/dashboard-access`)]);
  if (!access.is_open) return { entity, locked: true };

  const [gymList, requests, equipmentTypes] = await Promise.all([
    api.get(`${base}/gyms`),
    api.get(`${base}/maintenance-requests`),
    api.get("/api/equipment-types"),
  ]);
  const inventories = await forEachItem(gymList, (gym) => api.get(`/api/gyms/${gym.gym_id}/inventory`));

  return {
    entity,
    equipmentTypes,
    maxGyms: access.max_gyms,
    gyms: gymList.map((gym, index) => ({ ...gym, inventory: inventories[index] })),
    requests,
  };
}

// Managers also get the subscription, which stays open when the rest is locked, and their team.
export async function loadManagerData(entityId) {
  const base = `/api/municipal-entities/${entityId}`;
  const shared = await loadStaffData(entityId);
  const [subscriptions, payments, plans, staff] = await Promise.all([
    api.get(`${base}/subscriptions`),
    api.get(`${base}/payments`),
    api.get("/api/subscription-plans"),
    api.get(`${base}/staff`),
  ]);
  return { ...shared, subscriptions, payments, plans, staff, current: currentSubscription(subscriptions) };
}
