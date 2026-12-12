import { mockGyms } from "../data/mockGyms";
import { mockEquipmentTypes } from "../data/mockEquipmentTypes";
import { mockMunicipalEntities } from "../data/mockMunicipalEntities";

export const ALL_STATUSES = ["Pending", "In Progress", "Resolved", "Rejected", "Cancelled"];

export function isOpen(request) {
  return request.request_status === "Pending" || request.request_status === "In Progress";
}

export function gymName(gymId) {
  return mockGyms.find((gym) => gym.gym_id === gymId)?.gym_name ?? `Gym #${gymId}`;
}

export function equipmentName(typeId) {
  return mockEquipmentTypes.find((type) => type.equipment_type_id === typeId)?.equipment_name ?? "Not specified";
}

export function entityName(entityId) {
  return mockMunicipalEntities.find((entity) => entity.entity_id === entityId)?.entity_name ?? "Unknown";
}

export function daysSince(isoDate) {
  return Math.floor((Date.now() - new Date(isoDate)) / (1000 * 60 * 60 * 24));
}

export function formatDate(isoDate) {
  return new Date(isoDate).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}