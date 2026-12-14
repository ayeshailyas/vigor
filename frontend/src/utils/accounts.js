import { api } from "../services/api";

// Creates an account from AccountFields. The result includes its temporary password.
export function createAccount(path, { is_manager: manager, ...fields }, canHaveManagers) {
  return api.post(path, canHaveManagers ? { ...fields, is_manager: manager === "on" } : fields);
}
