import { useEffect, useRef, useState } from "react";
import RowAction from "../dashboard/RowAction";
import { api } from "../../services/api";
import { errorMessage } from "../../utils/errors";
import { CONDITIONS } from "../../utils/equipment";

const SAVE_DELAY = 700;
const field = "rounded-lg border border-border bg-surface px-3 py-2";

// One kind of equipment at a gym. Changes save by themselves: the condition right away, and the
// quantity once typing stops.
export default function EquipmentRow({ item, path, onChange }) {
  const [quantity, setQuantity] = useState(String(item.quantity));
  const [condition, setCondition] = useState(item.condition_status);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef(null);
  const savedQuantity = useRef(item.quantity);
  const name = item.equipment_name;
  const url = `${path}/${item.equipment_type_id}`;

  useEffect(() => () => clearTimeout(timer.current), []);

  async function save(change) {
    setStatus("Saving…");
    setError("");
    try {
      await api.put(url, change);
      await onChange();
      setStatus("Saved");
      return true;
    } catch (failure) {
      setStatus("");
      setError(errorMessage(failure));
      return false;
    }
  }

  async function saveQuantity(text) {
    clearTimeout(timer.current);
    const next = Number(text);
    const previous = savedQuantity.current;
    if (text === "" || !Number.isInteger(next) || next < 0 || next === previous) return;
    savedQuantity.current = next;
    if (!await save({ quantity: next })) {
      savedQuantity.current = previous;
      setQuantity(String(previous));
    }
  }

  function changeQuantity(text) {
    setQuantity(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => saveQuantity(text), SAVE_DELAY);
  }

  function leaveQuantity() {
    saveQuantity(quantity);
    // Anything that can't be saved goes back to what it was.
    setQuantity(String(savedQuantity.current));
  }

  async function changeCondition(next) {
    const previous = condition;
    setCondition(next);
    if (!await save({ condition_status: next })) setCondition(previous);
  }

  async function remove() {
    setBusy(true);
    setError("");
    try {
      await api.delete(url);
      await onChange();
    } catch (failure) {
      setError(errorMessage(failure));
      setBusy(false);
    }
  }

  return (
    <li className="py-3">
      {removing ? (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <p className="min-w-0 flex-1 basis-60">
            <span className="font-medium">Remove {name}?</span>{" "}
            <span className="text-muted">If it's only broken, keep it and choose Needs Repair.</span>
          </p>
          <span className="flex gap-4">
            <RowAction onClick={() => setRemoving(false)} disabled={busy} autoFocus aria-label={`Keep ${name}`}>Keep</RowAction>
            <RowAction danger onClick={remove} disabled={busy} aria-label={`Confirm removing ${name}`}>Remove</RowAction>
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 md:flex-nowrap md:gap-x-4">
          <p className="min-w-0 flex-1 basis-full font-medium wrap-anywhere md:basis-0">{name}</p>
          <span role="status" className="order-last basis-full text-xs text-muted empty:hidden md:order-none md:basis-auto">{status}</span>
          <input
            type="number" min="0" step="1" aria-label={`${name} quantity`} className={`${field} w-16 md:w-20`}
            value={quantity} onChange={(event) => changeQuantity(event.target.value)} onBlur={leaveQuantity}
            onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
          />
          <select aria-label={`${name} condition`} className={`${field} min-w-0 flex-1 md:w-36 md:flex-none`} value={condition} onChange={(event) => changeCondition(event.target.value)}>
            {CONDITIONS.map((option) => <option key={option}>{option}</option>)}
          </select>
          <RowAction danger onClick={() => setRemoving(true)} aria-label={`Remove ${name}`}>Remove</RowAction>
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-danger">{error}</p>}
    </li>
  );
}
