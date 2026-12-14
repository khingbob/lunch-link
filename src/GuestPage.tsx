import { roomPath } from "../packages/lunch-core/src/clock";
import { useEffect, useRef, useState } from "react";
import { CalendarDays, CheckCircle2, MapPin, UtensilsCrossed } from "lucide-react";
import { friendlyDate, lunchMeeting, meetingPoint, mensaInfo, timeEnd } from "./model";
import type { GuestReply, GuestRequest } from "../packages/lunch-core/src/room";
import "./guest.css";

export function guestClient(storage: Pick<Storage, "getItem" | "setItem">) {
  const key = "lunchlink-guest-device";
  const saved = storage.getItem(key);
  if (saved) return saved;
  // getRandomValues also works on the demo's plain HTTP Wi-Fi address.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const client = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  storage.setItem(key, client);
  return client;
}

export function GuestPage({ token }: { token: string }) {
  const [reply, setReply] = useState<GuestReply>();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const pending = useRef<AbortController | null>(null);

  async function send(op: GuestRequest["op"]) {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    const timeout = setTimeout(() => controller.abort(), 6500);
    setBusy(op !== "guestPreview");
    try {
      let client: string;
      try {
        client = guestClient(localStorage);
      } catch {
        setError("Allow browser storage to keep your seat when you reopen this link.");
        return;
      }
      const body: GuestRequest = { op, token, client, name: op === "guestJoin" ? name : undefined };
      const response = await fetch(roomPath(), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body), signal: controller.signal,
      });
      const result: GuestReply & { error?: string } = await response.json();
      if (pending.current !== controller) return;
      if (result.error) {
        setReply(undefined);
        setError(result.error);
      } else if (response.ok && result.lunch) {
        setReply(result);
        setError("");
      } else throw new Error();
    } catch {
      if (pending.current === controller) setError("Can’t reach LunchLink. Check your Wi-Fi and try again.");
    } finally {
      clearTimeout(timeout);
      if (pending.current === controller) {
        pending.current = null;
        setBusy(false);
      }
    }
  }

  useEffect(() => {
    void send("guestPreview");
    return () => {
      pending.current?.abort();
      pending.current = null;
    };
  }, [token]);

  const status = reply?.status;
  useEffect(() => {
    if (!status || status === "left") return;
    const timer = setInterval(() => {
      if (!document.hidden && !pending.current) void send("guestPreview");
    }, 6000);
    return () => clearInterval(timer);
  }, [status, token]);

  const lunch = reply?.lunch;
  return (
    <main className="guest-page">
      <section>
        <div className="brand">
          <span className="brand-mark"><UtensilsCrossed size={23} /></span>
          <span>lunchlink<span className="brand-period">.</span></span>
        </div>
        <div className="guest-card">
          {lunch && status !== "left" && <>
            <p className="guest-kicker">{status === "joined" ? <><CheckCircle2 size={18} /> You’re in, {reply.name}!</> : "Plus One invitation"}</p>
            <h1>{lunch.title}</h1>
            <div className="guest-details">
              <p><CalendarDays size={20} />{friendlyDate(lunch.date)} · {lunch.time}–{timeEnd(lunch.time)}</p>
              <p><MapPin size={20} /><span>{lunch.location}<small>{mensaInfo(lunch.location).address}</small></span></p>
            </div>
          </>}
          {status === "available" &&
            <form onSubmit={event => { event.preventDefault(); void send("guestJoin"); }}>
              <label htmlFor="guest-name">Your name</label>
              <input id="guest-name" maxLength={40} required value={name} onChange={event => setName(event.target.value)}
                placeholder="First name or nickname" aria-describedby="guest-note" />
              <small id="guest-note">No sign-up needed. The group will see this name. Please use a fictional name for the demo.</small>
              <button className="button primary" disabled={!name.trim() || busy}>{busy ? "Joining…" : "Join lunch"}</button>
            </form>}
          {status === "joined" && lunch && <>
            <div className="guest-meeting">
              <strong>Meet at {meetingPoint(lunch)}</strong>
              <p>{lunchMeeting(lunch).directions}</p>
            </div>
            {confirm ? <>
              <p>Leaving frees your seat. You’ll need a new link to rejoin.</p>
              <div className="guest-actions">
                <button className="button secondary" onClick={() => setConfirm(false)} disabled={busy}>Stay</button>
                <button className="button primary" onClick={() => void send("guestLeave")} disabled={busy}>Confirm</button>
              </div>
            </> : <>
              <small>Open this link in the same browser to see updates or leave.</small>
              <button className="button secondary" onClick={() => setConfirm(true)}>Leave lunch</button>
            </>}
          </>}
          {status === "left" && <>
            <h1>You left the lunch</h1>
            <p>Your seat is available again. Ask for a new link if you’d like to rejoin.</p>
          </>}
          {(status === "full" || status === "reserved") && <p role="status">
            {status === "full" ? "This table is full." : "Open seats are held for the waitlist."} This page updates if a seat opens.
          </p>}
          {error ? <>
            <p role="alert">{error}</p>
            <button className="button secondary" disabled={busy} onClick={() => void send("guestPreview")}>Try again</button>
          </> : !reply && <p role="status">Checking your invitation…</p>}
        </div>
      </section>
    </main>
  );
}
