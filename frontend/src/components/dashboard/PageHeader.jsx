import { usePageTitle } from "../../utils/usePageTitle";

// `tabTitle` names the browser tab when the heading itself wouldn't make sense there.
export default function PageHeader({ title, tabTitle = title, description, children }) {
  usePageTitle(tabTitle);

  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold text-primary">{title}</h1>
        {description && <p className="mt-1 text-muted">{description}</p>}
      </div>
      {children}
    </div>
  );
}
