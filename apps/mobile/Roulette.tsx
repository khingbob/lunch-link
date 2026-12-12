import { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { uuid } from "expo";
import { friendlyDate, timeEnd, userMensa } from "@lunchlink/core";
import {
  confirmRoulette, rouletteGroups, rouletteNoMatch, roulettePick, type RouletteProps,
} from "../../packages/lunch-core/src/roulette";
import { Action, attempt, s } from "./ui";

const generateHex = (bytes: number) => uuid.v4().replace(/-/g, "").slice(0, bytes * 2);

export function Roulette({ state, date, hours, onConfirm, onCancel }: RouletteProps) {
  const [draw] = useState(Math.random);
  const [turn, setTurn] = useState(0);
  const groups = rouletteGroups(state, date, hours);
  const group = roulettePick(groups, draw, turn);

  return (
    <ScrollView contentContainerStyle={s.body}>
      <Text style={s.title}>Lunch Roulette</Text>
      {group ? (
        <>
          <View accessibilityLiveRegion="polite" style={{ gap: 16 }}>
            <View style={[s.stack, { padding: 14, backgroundColor: "#eaf1e9", borderRadius: 12 }]}>
              <Text style={s.h2}>{friendlyDate(date)} · {group.time}–{timeEnd(group.time)}</Text>
              <Text style={s.text}>{group.location} · {group.language}</Text>
            </View>
            {group.students.map(({ member, interests }, index) => (
              <View key={member.id} style={[s.inline, { paddingLeft: 8 }]}>
                <Text accessible={false} style={[s.face, s.initial]}>{state.blind ? "?" : member.name[0]}</Text>
                <View style={s.flex}>
                  <Text style={s.h2}>{state.blind ? "Student " + (index + 1) : member.name}</Text>
                  <Text style={s.note}>{interests.join(" · ")}</Text>
                </View>
              </View>
            ))}
            {group.shared.length > 0 && <Text style={s.text}>Interests in common with you · {group.shared.join(", ")}</Text>}
          </View>
          <Text style={s.note}>These two fictional students opted in. Confirm to join them for a private lunch.</Text>
          <Action label="Confirm lunch" kind="primary"
            press={() => attempt(() => onConfirm(confirmRoulette(state, group, generateHex)))}/>
          {groups.length > 1 && <Action label="Reroll" kind="outline" press={() => setTurn(current => current + 1)}/>}
        </>
      ) : (
        <>
          <Text style={s.h2}>No group available · {friendlyDate(date)} at {userMensa(state.preferences)}</Text>
          <Text style={s.text}>{rouletteNoMatch(state)}</Text>
        </>
      )}
      <Action label="Cancel" press={onCancel}/>
    </ScrollView>
  );
}
