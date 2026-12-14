import { useEffect, useState } from "react";
import ErrorMessage from "../ErrorMessage";
import LoadingSpinner from "../LoadingSpinner";
import { siteInfo } from "../../data/siteInfo";
import { api } from "../../services/api";

const details = [
  ["Name", "entity_name"],
  ["Address", "address"],
  ["Email", "contact_email"],
  ["Phone", "contact_phone"],
];

// Loads its own data because Settings also opens when the dashboard is locked.
export default function MunicipalityInfo({ entityId }) {
  const [entity, setEntity] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    api.get(`/api/municipal-entities/${entityId}`).then(
      (data) => !ignore && setEntity(data),
      (failure) => !ignore && setError(failure.message),
    );
    return () => { ignore = true; };
  }, [entityId]);

  if (error) return <ErrorMessage message={error} />;
  if (!entity) return <LoadingSpinner />;

  return (
    <>
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        {details.map(([label, key]) => (
          <div key={key}>
            <dt className="text-muted">{label}</dt>
            <dd className="mt-0.5 font-medium wrap-anywhere">{entity[key] || "Not added"}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm text-muted">
        To change these, email{" "}
        <a href={`mailto:${siteInfo.email}`} className="font-semibold text-primary underline">{siteInfo.email}</a>.
      </p>
    </>
  );
}
