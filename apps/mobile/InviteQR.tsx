import { campusNow } from "../../packages/lunch-core/src/clock";
import { useMemo, useState } from "react";
import { Alert, Share, Text, View } from "react-native";
import { toQR } from "toqr";
import { inviteQRLayout, isLocalInvite } from "../../packages/lunch-core/src/qr";
import { Action, s } from "./ui";

export function InviteQR({ url }: { url: string }) {
  const [open, setOpen] = useState(true);
  const code = useMemo(() => open ? inviteQRLayout(url, toQR) : null, [open, url]);
  const scale = code ? Math.floor(222 / code.size) : 0;

  async function share() {
    try {
      await Share.share({ message: url });
    } catch {
      Alert.alert("Couldn’t share the link", "Press and hold the link to copy it.");
    }
  }

  return (
    <View style={s.stack}>
      <Action kind="outline" label={open ? "Hide invite QR" : "Show invite QR"} press={() => setOpen(!open)}/>
      {open && (
        <View style={[s.stack, { alignItems: "center", backgroundColor: "#eaf1e9", padding: 12, borderRadius: 12 }]}>
          {isLocalInvite(url) ? (
            <Text style={[s.note, s.danger]}>This link only works on this device. Use the computer’s Wi-Fi address to invite another phone.</Text>
          ) : code && <Text style={s.note}>Scan with your phone’s camera on the same Wi-Fi.</Text>}
          {code ? (
            <View accessible accessibilityRole="image" accessibilityLabel="Lunch invitation QR code"
              style={{ width: scale * code.size, height: scale * code.size, backgroundColor: "white" }}>
              {code.runs.map(({ x, y, length }) => (
                <View key={`${x}-${y}`} style={{ position: "absolute", backgroundColor: "black",
                  left: x * scale, top: y * scale, width: length * scale, height: scale }}/>
              ))}
            </View>
          ) : <Text style={s.note}>This link is too long for a QR code. Share it below.</Text>}
          <Text selectable style={s.note}>{url}</Text>
          <Action label="Share link" press={share}/>
        </View>
      )}
    </View>
  );
}

import type { Lobby } from "@lunchlink/core";
import type { Rooms } from "../../packages/lunch-core/src/useRooms";
import { lunchEnd } from "../../packages/lunch-core/src/chat";

export function PlusOne({ lunch, rooms }: { lunch: Lobby; rooms: Rooms }) {
  const [link, setLink] = useState("");
  if (lunch.members.length >= lunch.capacity || lunch.reserved || campusNow() >= lunchEnd(lunch)) return null;
  return <View style={s.stack}>
    <Action label="Plus One · Invite without signup" kind="outline" press={async () => {
      const url = link || await rooms.guestLink(lunch);
      if (!url) return;
      setLink(url);
      try { await Share.share({ message: url }); }
      catch { Alert.alert("Press and hold the guest link to copy it."); }
    }}/>
    {!!link && <>
      <Text style={s.note}>One guest can use this link. Their seat is taken only when they join.</Text>
      <Text selectable style={s.text}>{link}</Text>
    </>}
  </View>;
}
