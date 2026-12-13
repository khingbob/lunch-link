import { campusNow } from "../packages/lunch-core/src/clock";
import { useMemo, useRef, useState } from "react";
import { Copy, QrCode } from "lucide-react";
import { toQR } from "toqr";
import { inviteQRLayout, isLocalInvite } from "../packages/lunch-core/src/qr";

export function InviteQR({ url }: { url: string }) {
  const [open, setOpen] = useState(true);
  return (
    <section style={{ marginTop: 8 }}>
      <button type="button" className="text-button" aria-expanded={open} onClick={() => setOpen(!open)}
        style={{ minHeight: 44, fontSize: 14, fontWeight: 700, color: "var(--green)" }}>
        <QrCode size={18} /> {open ? "Hide" : "Show"} invite QR
      </button>
      {open && <InviteLink key={url} url={url} />}
    </section>
  );
}

function InviteLink({ url }: { url: string }) {
  const code = useMemo(() => inviteQRLayout(url, toQR), [url]);
  const link = useRef<HTMLSpanElement>(null);
  const [status, setStatus] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Link copied.");
    } catch {
      // Clipboard access is usually unavailable over plain HTTP on a LAN.
      if (link.current) window.getSelection()?.selectAllChildren(link.current);
      setStatus("Use your device’s Copy command on the link above.");
    }
  }

  return (
    <div style={{ display: "grid", justifyItems: "center", gap: 8, padding: 12, borderRadius: 12,
      background: "var(--mint)", textAlign: "center", fontSize: 14, lineHeight: 1.5 }}>
      {isLocalInvite(url) ? (
        <strong style={{ color: "#963a25" }}>This link only works on this device. Open LunchLink at the
          computer’s Wi-Fi address to invite another phone.</strong>
      ) : code && <span>Scan with your phone’s camera on the same Wi-Fi.</span>}
      {code ? (
        <svg role="img" aria-label="Lunch invitation QR code" viewBox={`0 0 ${code.size} ${code.size}`}
          shapeRendering="crispEdges" style={{ width: "100%", maxWidth: 222, background: "white" }}>
          <path fill="black" d={code.runs.map(({ x, y, length }) => `M${x} ${y}h${length}v1H${x}Z`).join("")} />
        </svg>
      ) : <span>This link is too long for a QR code. Copy it below.</span>}
      <span ref={link} style={{ overflowWrap: "anywhere", userSelect: "all", WebkitUserSelect: "all" }}>{url}</span>
      <button type="button" className="button secondary" onClick={copy} style={{ fontSize: 14, minHeight: 44 }}>
        <Copy size={16} /> Copy link
      </button>
      <span role="status">{status}</span>
    </div>
  );
}

import type { Lobby } from "./model";
import type { Rooms } from "../packages/lunch-core/src/useRooms";
import { lunchEnd } from "../packages/lunch-core/src/chat";

export function PlusOne({ lunch, rooms }: { lunch: Lobby; rooms: Rooms }) {
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  if (lunch.members.length >= lunch.capacity || lunch.reserved || campusNow() >= lunchEnd(lunch)) return null;
  return <details className="group-names plus-one">
    <summary>Plus One · Invite without signup</summary>
    <p className="lunch-note">One guest can use this link. Their seat is taken only when they join.</p>
    {link ? <InviteLink key={link} url={link}/> :
      <button className="button secondary full-width" disabled={busy} onClick={async () => {
        setBusy(true);
        try { setLink(await rooms.guestLink(lunch) ?? ""); }
        finally { setBusy(false); }
      }}>{busy ? "Creating…" : "Create guest link"}</button>}
  </details>;
}
