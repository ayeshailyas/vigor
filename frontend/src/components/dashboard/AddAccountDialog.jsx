import AccountFields from "./AccountFields";
import FormDialog from "./FormDialog";
import { createAccount } from "../../utils/accounts";

// Creates an account and passes the result, with its temporary password, to
// onAdded. `path` is the endpoint. `noun` is what one is called, like "staff member".
export default function AddAccountDialog({ noun, path, canHaveManagers = false, defaults, onAdded, onClose }) {
  return (
    <FormDialog
      title={`Add ${/^[aeiou]/.test(noun) ? "an" : "a"} ${noun}`} submitLabel={`Add ${noun}`}
      onSubmit={async (fields) => onAdded(await createAccount(path, fields, canHaveManagers))} onClose={onClose}
    >
      <AccountFields canHaveManagers={canHaveManagers} defaults={defaults} />
    </FormDialog>
  );
}
