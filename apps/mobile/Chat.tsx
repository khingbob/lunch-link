import { campusNow } from "../../packages/lunch-core/src/clock";
import { useRef, useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";
import { type Lobby } from "@lunchlink/core";
import { chatEnd } from "../../packages/lunch-core/src/chat";
import type { Rooms } from "../../packages/lunch-core/src/useRooms";
import { Action, s } from "./ui";

export function Chat({ lunch, rooms }: { lunch: Lobby; rooms: Rooms }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const list = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const closed = rooms.reply?.chatEnded || campusNow() >= chatEnd(lunch);
  return <View style={s.stack}>
    <Action label={open ? "Hide group chat" : "Group chat"} press={() => {
      if (!open && !closed && !rooms.reply) void rooms.connect(lunch);
      setOpen(!open);
    }}/>
    {open && (closed ? <Text style={s.note}>This chat closed 15 minutes after the start.</Text> : <>
      <Text style={s.note}>Only attendees can read this chat. Use it to agree where to meet. It closes 15 minutes after the start.</Text>
      {rooms.offline && <Text style={s.note}>Offline demo · Sample messages on this device. Replies are simulated until the demo server is back.</Text>}
      <ScrollView nestedScrollEnabled ref={list} style={{ maxHeight: 200 }} onContentSizeChange={() => list.current?.scrollToEnd()}>
        {rooms.reply?.messages.map((message, index) => <Text style={s.text} key={index}>
          <Text style={{ fontWeight: "700" }}>{message.name} · </Text>{message.text}
        </Text>)}
      </ScrollView>
      <View style={s.inline}>
        <TextInput style={[s.flex, s.input]} accessibilityLabel="Message" value={text} onChangeText={setText}
          placeholder="Message the group…" maxLength={500}/>
        <Action label="Send" kind="primary" press={async () => {
          if (text.trim() && await rooms.act(lunch, { op: "send", text })) setText(current => current === text ? "" : current);
        }}/>
      </View>
    </>)}
  </View>;
}
