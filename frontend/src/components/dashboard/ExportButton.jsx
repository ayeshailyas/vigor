import { useState } from "react";
import { Download } from "lucide-react";
import Button from "../Button";
import { downloadExcel } from "../../utils/excel";
import { isoDate } from "../../utils/format";

// Downloads an Excel file. getSheets returns the sheets described in utils/excel.js.
// The file name ends in today's date unless the report covers its own dates.
export default function ExportButton({ name, dates = isoDate(), getSheets, disabled = false }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleClick() {
    setBusy(true);
    setFailed(false);
    try {
      await downloadExcel(`vigor-${name}-${dates}`, getSheets());
    } catch {
      setFailed(true);
    }
    setBusy(false);
  }

  return (
    <div>
      <Button variant="outline" onClick={handleClick} disabled={disabled || busy} className="flex items-center gap-2">
        <Download size={18} aria-hidden="true" />
        {busy ? "Exporting…" : "Export to Excel"}
      </Button>
      {failed && <p role="alert" className="mt-1 text-sm text-danger">Couldn't create the file. Try again.</p>}
    </div>
  );
}
