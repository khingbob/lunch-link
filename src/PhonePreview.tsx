import { useEffect, useState } from "react";
import { Monitor } from "lucide-react";
import "./phone-preview.css";

const WIDTH = 390;
const HEIGHT = 844;
const BEZEL = 12;
const KEY = "lunchlink:phone-preview";

/** True inside the preview frame, so the frame never offers a preview of itself. */
export const inPhoneFrame = window.self !== window.top;

export function usePhonePreview() {
  const [open, setOpen] = useState(() => {
    try {
      return !inPhoneFrame && sessionStorage.getItem(KEY) === "1";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    // The framed page shares this tab's session storage and must not clear the setting.
    if (inPhoneFrame) return;
    try {
      if (open) sessionStorage.setItem(KEY, "1");
      else sessionStorage.removeItem(KEY);
    } catch {
      // Private browsing may block storage. The preview still works for this visit.
    }
  }, [open]);
  return [open, setOpen] as const;
}

function fit() {
  const height = HEIGHT + BEZEL * 2;
  const width = WIDTH + BEZEL * 2;
  return Math.min(1, (window.innerHeight - 96) / height, (window.innerWidth - 32) / width);
}

export function PhonePreview({ onClose }: { onClose: () => void }) {
  const [scale, setScale] = useState(fit);
  useEffect(() => {
    const resize = () => setScale(fit());
    const escape = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("resize", resize);
    window.addEventListener("keydown", escape);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", escape);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);
  return (
    <div className="phone-preview" role="dialog" aria-modal="true" aria-label="Phone preview">
      <div className="phone-preview-bar">
        <span>Phone preview · {WIDTH} × {HEIGHT}</span>
        <button onClick={onClose}><Monitor size={15}/> Back to desktop</button>
      </div>
      <div className="phone-preview-stage" style={{
        width: (WIDTH + BEZEL * 2) * scale,
        height: (HEIGHT + BEZEL * 2) * scale,
      }}>
        <div className="phone-frame" style={{ padding: BEZEL, transform: `scale(${scale})` }}>
          <iframe title="LunchLink on a phone" src={location.pathname + location.search}
            width={WIDTH} height={HEIGHT}/>
        </div>
      </div>
    </div>
  );
}
