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
    <Dialog title="Check-in code" onClose={onClose}>
      <div className="text-center">
        <p className="font-semibold wrap-anywhere">{gym.gym_name}</p>
        <p className="text-sm text-muted wrap-anywhere">{gym.address}</p>
        {/* Drawn large so it prints sharply. The image includes the white edge that scanners need. */}
        <div className="mx-auto mt-4 w-full max-w-64 overflow-hidden rounded-xl border border-border">
          <QRCodeCanvas
            ref={canvas} value={url} size={1024} marginSize={4} level="M"
            title={`Check-in QR code for ${gym.gym_name}`}
            style={{ display: "block", width: "100%", height: "auto" }}
          />
        </div>
        <p className="mt-2 text-xs text-muted wrap-anywhere">{url}</p>
        <p className="mt-4 text-sm text-balance">Print it and post it at the gym. Members scan it with their phone's camera to check in.</p>
      </div>
      <Button onClick={download} className="mt-5 w-full">Download image</Button>
    </Dialog>
  );
}
