export const mockMaintenanceRequests = [
  {
    request_id: 1,
    gym_id: 1,
    user_id: 1,
    equipment_type_id: 2,
    description: "Parallel bars are loose.",
    request_status: "Pending",
    submitted_at: "2026-12-02T12:00:00Z",
    resolved_at: null,
  },
  {
    request_id: 2,
    gym_id: 2,
    user_id: 2,
    equipment_type_id: 1,
    description: "Pull-up bar needs repainting.",
    request_status: "Resolved",
    submitted_at: "2026-12-01T12:00:00Z",
    resolved_at: "2026-12-03T12:00:00Z",
  },
];