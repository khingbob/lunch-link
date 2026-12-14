import { campusNow } from "../packages/lunch-core/src/clock";
import { useEffect, useRef, useState } from "react";
import type { Lobby } from "./model";
import type { Rooms } from "../packages/lunch-core/src/useRooms";
import { chatEnd } from "../packages/lunch-core/src/chat";

export function Chat({ lunch, rooms }: { lunch: Lobby; rooms: Rooms }) {
  const [text, setText] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const messages = rooms.reply?.messages;
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages?.at(-1)?.at]);
  if (rooms.reply?.chatEnded || campusNow() >= chatEnd(lunch)) {
    return <p className="lunch-note">This chat closed 15 minutes after the start.</p>;
  }
  return <section className="lunch-chat">
    <p className="muted-note">Only attendees can read this chat. Use it to agree where to meet. It closes 15 minutes after the start.</p>
    <div role="log" aria-label="Group chat" ref={log}>
      {messages?.length ? messages.map((message, index) =>
        <p key={index}><strong>{message.name}</strong> <small>{new Date(message.at).toLocaleTimeString("en-GB", { hour:"2-digit", minute:"2-digit" })}</small>
          <br/>{message.text}</p>) : <p>Say hello or tell the group where to meet.</p>}
    </div>
    <form onSubmit={async e => {
      e.preventDefault();
      if (text.trim() && await rooms.act(lunch, { op: "send", text })) setText(current => current === text ? "" : current);
    }}>
      <input aria-label="Message" value={text} onChange={e => setText(e.target.value)} placeholder="Message the group…" maxLength={500}/>
      <button className="button primary" disabled={!text.trim()}>Send</button>
    </form>
    {rooms.error && <p role="status">{rooms.error}</p>}
  </section>;
}
