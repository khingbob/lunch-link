import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Keyboard, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { examples, makeUseConcierge, type ConciergeProps } from "../../packages/lunch-core/src/useConcierge";
import { Action, s } from "./ui";
import { cancelVoice, listen, supportsVoice } from "./voice";

const useConcierge = makeUseConcierge({ useRef, useState, useEffect });

function Matching() {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(progress, { toValue: 1, duration: 980, useNativeDriver: true }));
    let mounted = true;
    function update(reduced: boolean) {
      if (!mounted) return;
      if (reduced) { loop.stop(); progress.setValue(0); }
      else loop.start();
    }
    const listener = AccessibilityInfo.addEventListener("reduceMotionChanged", update);
    void AccessibilityInfo.isReduceMotionEnabled().then(update);
    return () => { mounted = false; listener.remove(); loop.stop(); };
  }, [progress]);
  return <View style={styles.matching} accessibilityLiveRegion="polite">
    <View style={styles.orbit} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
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
    </View>
    <Text style={s.h2}>Finding your table…</Text>
    <Text style={s.note}>Checking your breaks and open seats</Text>
  </View>;
}

export function Concierge(props: ConciergeProps) {
  const assistant = useConcierge(props);
  const { query, phase, change, error, lunch, result, language } = assistant;
  const field = useRef<React.ComponentRef<typeof TextInput>>(null);
  const listening = phase === "listening";
  useEffect(() => cancelVoice, []);

  async function microphone() {
    Keyboard.dismiss();
    if (listening) {
      cancelVoice();
      change(query);
      return;
    }
    assistant.setPhase("listening");
    try {
      const transcript = await listen(language);
      if (transcript) change(transcript);
      else assistant.setPhase("ready");
    } catch { assistant.failed(); }
  }

  return <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
    <Action label="‹ Explore" press={props.back}/>
    <Text style={s.title}>Lunch concierge</Text>
    {phase === "searching" ? <>
      <Matching/>
      <Action label="Cancel" press={() => change(query)}/>
    </> : <>
      <Text style={s.text}>Tell me when you’re free and what you’re in the mood for.</Text>
      <TextInput ref={field} style={[s.input, styles.field]} value={query} onChangeText={change} maxLength={500}
        multiline editable={!listening} accessibilityLabel="Lunch request" placeholderTextColor="#647469"
        placeholder="I’m free tomorrow at one. Find me a table."/>
      {supportsVoice() ? <View style={s.row}>
        <Action kind="outline" label={listening ? "Stop listening" : "Speak"} press={microphone}/>
        {!listening && <Action label={"Speech · " + (language === "en-US" ? "English" : "Deutsch")}
          press={() => assistant.setLanguage(language === "de-DE" ? "en-US" : "de-DE")}/>}
      </View> : <Text style={s.note}>Use your keyboard’s microphone to dictate.</Text>}
      {!!error && <Text accessibilityRole="alert" style={s.danger}>{error}</Text>}
      {result ? <>
        <Text style={s.kicker}>{result.source === "local" ? "Local match" : "AI-assisted search"}</Text>
        {lunch && <Text style={s.h2}>{lunch.title}</Text>}
        <Text style={s.text}>{result.reason}</Text>
        {lunch && !listening && <Action kind="primary" label="View lunch" press={() => props.onOpen(lunch)}/>}
        {!listening && <Action label="Ask again" press={() => { change(""); field.current?.focus(); }}/>}
      </> : !listening && <>
        {!!query.trim() && <Action kind="primary" label="Find my lunch" press={() => { Keyboard.dismiss(); void assistant.search(); }}/>}
        <View style={s.stack}>
          {examples.map(example => <Action key={example} kind="outline" label={example}
            press={() => { change(example); field.current?.focus(); }}/>)}
        </View>
      </>}
      <Text style={s.note}>Voice uses your device’s speech service. Only the text you submit goes to the demo server and, when enabled, OpenAI.</Text>
    </>}
  </ScrollView>;
}

const styles = StyleSheet.create({
  field: { minHeight: 112, paddingVertical: 14, textAlignVertical: "top" },
  matching: { alignItems: "center", gap: 8, paddingVertical: 24, backgroundColor: "#eaf5e9", borderRadius: 18 },
  orbit: { width: 96, height: 110 },
  ingredient: { position: "absolute", top: 20, width: 17, height: 17 },
  bowl: { position: "absolute", bottom: 10, width: 96, height: 49, backgroundColor: "#194b3d",
    borderTopColor: "#41836c", borderTopWidth: 5, borderRadius: 5, borderBottomLeftRadius: 48, borderBottomRightRadius: 48 },
  face: { textAlign: "center", color: "white", fontSize: 18, lineHeight: 36 },
});
