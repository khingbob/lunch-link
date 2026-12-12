import { useState } from "react";
import { Text, View } from "react-native";
import { inviteBlock, type Demo, type Lobby } from "@lunchlink/core";
import { joinPair, pairBlock, pairFriends } from "../../packages/lunch-core/src/pair";
import { Action, attempt, s } from "./ui";

export function BringFriend({ state, lunch, code, onJoined }: {
  state: Demo; lunch: Lobby; code?: string; onJoined: (state: Demo) => void;
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string>();
  const blocked = pairBlock(state, lunch);
  const friends = pairFriends(state);
  const chosen = friends.find(friend => friend.id === selected);

  return (
    <View style={s.stack}>
      <Action kind="outline" label={open ? "Hide friend options" : "Bring a friend"} press={() => {
        setSelected(undefined);
        setOpen(!open);
      }}/>
      {open && (blocked ? <Text style={s.note}>{blocked}</Text> : !friends.length ? (
        <Text style={s.note}>Add a past lunch mate in Profile to join together.</Text>
      ) : chosen ? (
        <>
          <Text style={s.text}>Has {chosen.name} agreed to join you for this date only?</Text>
          <View style={s.row}>
            <Action label="Cancel" press={() => setSelected(undefined)}/>
            <Action kind="primary" label="Yes, join together" press={() => attempt(() => {
              onJoined(joinPair(state, lunch.id, chosen.id, code));
            })}/>
          </View>
        </>
      ) : friends.map(friend => {
        const unavailable = inviteBlock(state.lobbies, lunch, friend);
        const reason = state.blind && unavailable ? "Unavailable" : unavailable;
        return reason ? <Text key={friend.id} style={s.note}>{friend.name} · {reason}</Text> :
          <Action key={friend.id} label={`Join with ${friend.name}`} press={() => setSelected(friend.id)}/>;
      }))}
    </View>
  );
}
