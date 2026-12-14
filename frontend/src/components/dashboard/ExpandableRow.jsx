import { ChevronDown } from "lucide-react";

// A row in a ListSection that opens to show more. `open` holds it open, for example while searching.
export default function ExpandableRow({ summary, open = false, children }) {
  return (
    <li>
      <details className="group" open={open || undefined}>
        <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-4 hover:bg-green-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
          {summary}
          <ChevronDown className="h-5 w-5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="border-t border-border bg-background px-5">{children}</div>
      </details>
    </li>
  );
}
