import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Keyboard, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { userMensa } from "@lunchlink/core";
import { examples, makeUseConcierge, textNotice, voiceNotice, type ConciergeProps } from "../../packages/lunch-core/src/useConcierge";
import { Action, s } from "./ui";
import { cancelVoice, listen, supportsVoice } from "./voice";

const useConcierge = makeUseConcierge({ useRef, useState, useEffect });

function Indicator({ phase }: { phase: "ready" | "listening" | "searching" }) {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (phase === "ready") return;
    const loop = Animated.loop(Animated.timing(progress, { toValue: 1, duration: 980, useNativeDriver: true }));
    let mounted = true;
    function update(reduced: boolean) {
      if (!mounted) return;
      if (reduced) { loop.stop(); progress.setValue(0); }
      else loop.start();
    }
    const listener = AccessibilityInfo.addEventListener("reduceMotionChanged", update);
    void AccessibilityInfo.isReduceMotionEnabled().then(update);
    return () => { mounted = false; listener.remove(); loop.stop(); progress.setValue(0); };
  }, [progress, phase]);
  const heights = [16, 29, 42, 29, 16];
  return <View style={styles.orbit} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    {phase === "listening" ? <View style={styles.voice}>
      <Animated.View style={[styles.ring, {
        opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [.7, 0] }),
        transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 1.36] }) }],
      }]}/>
      {heights.map((height, i) => <Animated.View key={i} style={[styles.wave, { height, transform: [{
        scaleY: progress.interpolate({ inputRange: [0, .15 + i * .15, 1], outputRange: [1, .32, 1] }),
      }] }]}/>)}
    </View> : <>
      {["#76a851", "#f27b55", "#ffbf44", "#46936c"].map((backgroundColor, i) => (
        <Animated.View key={backgroundColor} style={[styles.ingredient, {
          backgroundColor, left: 10 + i * 20, borderRadius: i === 1 ? 10 : 4,
          transform: [{ translateY: progress.interpolate({
            inputRange: [0, .15 + i * .1, .48 + i * .1, 1],
            outputRange: [0, -16, 40, 0],
          }) }, { rotate: progress.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) }],
        }]}/>
      ))}
      <Animated.View style={[styles.bowl, { transform: [{ rotate: progress.interpolate({
        inputRange: [0, .25, .75, 1], outputRange: ["0deg", "-6deg", "6deg", "0deg"],
      }) }] }]}>
        <Text style={styles.face}>•  ◡  •</Text>
      </Animated.View>
    </>}
  </View>;
}

export function Concierge(props: ConciergeProps) {
  const assistant = useConcierge(props);
  const { query, phase, change, error, lunch, result, language, partial, speak } = assistant;
  const field = useRef<React.ComponentRef<typeof TextInput>>(null);
  const listening = phase === "listening";
  const available = supportsVoice();

  function microphone() {
    Keyboard.dismiss();
    speak((done, fail) => {
      void listen(language).then(done, fail);
      return cancelVoice;
    });
  }

  return <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
    <View style={s.row}>
      <Action label="‹ Back to For you" press={props.back}/>
      <Text style={s.note}>{userMensa(props.state.preferences)}</Text>
    </View>
    <View style={styles.center}>
      <Indicator phase={phase}/>
      <Text accessibilityRole="header" style={[s.title, styles.copy]}>Lunch concierge</Text>
    </View>
    {phase !== "ready" ? <View style={styles.center}>
      <Text accessibilityLiveRegion="polite" style={s.h2}>{listening ? "Listening…" : "Finding your table…"}</Text>
      <Text style={[s.text, styles.copy]} numberOfLines={5}>
        {listening ? partial || "Speak naturally. I’ll search when you finish." : "“" + query + "”"}
      </Text>
      <Action kind="outline" label="Cancel" press={() => change(query)}/>
    </View> : result ? <>
      <View style={styles.center} accessibilityLiveRegion="polite">
        <Text style={[s.note, styles.copy]}>“{query}”</Text>
        <Text style={s.kicker}>{result.source === "local" ? "Local match" : "AI-assisted search"}</Text>
        <Text style={[s.h2, styles.copy]}>{lunch?.title ?? "No match this time"}</Text>
        <Text style={[s.text, styles.copy]}>{result.reason}</Text>
      </View>
      {lunch && <Action kind="primary" label="View lunch" press={() => props.onOpen(lunch)}/>}
      <View style={s.row}>
        <Action label="Edit request" press={() => change(query)}/>
        <Action label="Ask again" press={() => change("")}/>
      </View>
    </> : <>
      <Text style={[s.text, styles.copy]}>Tell me when you’re free and what you’re in the mood for.</Text>
      <View style={styles.composer}>
        <TextInput ref={field} style={styles.field} value={query} onChangeText={change} maxLength={500}
          multiline accessibilityLabel="Lunch request" placeholderTextColor="#647469"
          placeholder="I’m free tomorrow at one. Find me a table."/>
        {available && <View style={s.row}>
          <Action kind="outline" label="Speak" press={microphone}/>
          <Action label={"Speech · " + (language === "en-US" ? "English" : "Deutsch")}
            press={() => assistant.setLanguage(language === "de-DE" ? "en-US" : "de-DE")}/>
        </View>}
        {!!query.trim() && <Action kind="primary" label="Find my lunch" press={() => { Keyboard.dismiss(); assistant.search(); }}/>}
      </View>
      {!!error && <Text accessibilityRole="alert" style={s.danger}>{error}</Text>}
      <Text style={[s.note, styles.copy]}>{available ? voiceNotice : "Use your keyboard’s microphone to dictate."} {textNotice}</Text>
      <View>
        {examples.map(example => <Action key={example} label={example}
          press={() => { change(example); field.current?.focus(); }}/>)}
      </View>
    </>}
  </ScrollView>;
}

const styles = StyleSheet.create({
  composer: { gap: 8, padding: 14, borderRadius: 22, borderWidth: 1, borderColor: "#cbd8cf", backgroundColor: "white" },
  field: { minHeight: 72, fontSize: 17, color: "#1c362b", textAlignVertical: "top" },
  center: { alignItems: "center", gap: 10 },
  copy: { textAlign: "center" },
  orbit: { width: 96, height: 110, alignItems: "center", justifyContent: "center" },
  voice: { width: 94, height: 94, borderRadius: 47, alignItems: "center", justifyContent: "center",
    gap: 6, backgroundColor: "#24694f", flexDirection: "row" },
  ring: { position: "absolute", width: 94, height: 94, borderRadius: 47, borderWidth: 2, borderColor: "#73ad85" },
  wave: { width: 5, borderRadius: 5, backgroundColor: "#f7fff0" },
  ingredient: { position: "absolute", top: 20, width: 17, height: 17 },
  bowl: { position: "absolute", bottom: 10, width: 96, height: 49, backgroundColor: "#194b3d",
    borderTopColor: "#41836c", borderTopWidth: 5, borderRadius: 5, borderBottomLeftRadius: 48, borderBottomRightRadius: 48 },
  face: { textAlign: "center", color: "white", fontSize: 18, lineHeight: 36 },
});
