import { useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";
import Button from "../Button";
import Dialog from "./Dialog";

// The code members scan at a gym. It holds the link to the gym's check-in page,
// which includes the gym's ID.
export default function GymQrDialog({ gym, onClose }) {
  const canvas = useRef(null);
  const url = `${window.location.origin}/gyms/${gym.gym_id}/check-in`;

  function download() {
    const link = document.createElement("a");
    link.href = canvas.current.toDataURL("image/png");
    link.download = `vigor-check-in-gym-${gym.gym_id}.png`;
    link.click();
  }

  return (
    <Dialog title={`Check-in code for ${gym.gym_name}`} onClose={onClose}>
      <p className="text-sm text-muted">
        Print this and post it at the gym. Members scan it with their phone's camera to check in.
      </p>
      {/* Drawn large so it prints sharply. */}
      <QRCodeCanvas
        ref={canvas} value={url} size={1024} marginSize={4} level="M"
        title={`Check-in QR code for ${gym.gym_name}`}
        className="mx-auto my-2" style={{ width: "100%", maxWidth: "16rem", height: "auto" }}
      />
      <p className="text-center text-xs text-muted wrap-anywhere">{url}</p>
      <div className="mt-4 flex justify-end gap-3">
        <Button variant="outline" onClick={onClose}>Close</Button>
        <Button onClick={download}>Download image</Button>
      </div>
    </Dialog>
  );
}
