import { meetingNote } from "../../packages/lunch-core/src/meetup";
import { useState } from "react";
import { Alert, ScrollView, Share, Text, View } from "react-native";
import {
  attending, DEMO_USER, depart, friendlyDate, getPastLunchMates, hasOverlap, inviteBlock,
  lunchMeeting, mensaInfo, respondInvite, sendInvite, seriesFrom, signFor,
  type Demo, type Lobby,
} from "@lunchlink/core";
import { canOffer } from "../../packages/lunch-core/src/hungry";
import { LunchDNA } from "./LunchDNA";
import { Chat } from "./Chat";
import { InviteQR, PlusOne } from "./InviteQR";
import { arrivals, canRelease, type Rooms } from "../../packages/lunch-core/src/useRooms";
import { BringFriend } from "./BringFriend";
import { TableMap } from "./TableMap";
import { Action, attempt, People, s } from "./ui";

export function LunchDetail({ rooms, lunch, code, state, update, back, join, signing, toggleSign }: {
  rooms: Rooms; lunch: Lobby; code?: string; state: Demo; update: (next: Demo) => void; back: () => void;
  join: (regular: boolean) => void; signing: boolean; toggleSign: () => void;
}) {
  const [showArrival, setShowArrival] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [datesOpen, setDatesOpen] = useState(false);
  const joined = attending(lunch);
  const host = lunch.host.id === DEMO_USER.id;
  const dates = seriesFrom(state.lobbies, lunch);
  const booked = dates.filter(attending).length;
  const spot = lunchMeeting(lunch);
  const venue = mensaInfo(lunch.location);
  const sign = signFor(lunch.id);
  const time = `${friendlyDate(lunch.date)} · ${lunch.time}`;
  const friends = getPastLunchMates(state.lobbies, DEMO_USER.id).filter(m => state.friends.includes(m.id));
  const blocked = lunch.members.length >= lunch.capacity ? "This lunch is full." :
    hasOverlap(state.lobbies, lunch, [DEMO_USER.id]) ? "You already have lunch at this time." : "";
  const verb = host ? "Cancel" : "Leave";

  function confirmDeparture(following: boolean) {
    const title = following ? `${verb} this and later bookings (${booked})?` : `${verb} this lunch?`;
    Alert.alert(title, host ? "This removes the selected dates for everyone." : "Your seats will be released.", [
      { text: "Keep booking", style: "cancel" },
      { text: verb, style: "destructive", onPress: async () => {
        if (!await rooms.depart(following ? dates.filter(attending) : [lunch])) return;
        update(depart(state, lunch, following));
        back();
      } },
    ]);
  }

  if (signing && joined) return (
    <ScrollView contentContainerStyle={[s.sign, { backgroundColor: sign.paper }]}>
      <Text style={[s.kicker, { color: sign.ink }]}>LunchLink · {venue.name} · {venue.floor}</Text>
      <Text style={s.glyph} accessibilityLabel={sign.name}>{sign.glyph}</Text>
      <Text style={[s.signText, { color: sign.ink }]}>{spot.name}</Text>
      <Text style={[s.h2, { color: sign.ink }]}>{time}</Text>
      {lunch.tableNumber && <Text style={[s.h2, { color: sign.ink }]}>Table {lunch.tableNumber}</Text>}
      <Action kind="outline" label="Share meeting directions" press={() => {
        void Share.share({ message: meetingNote(lunch) }).catch(() => Alert.alert("Meeting directions", meetingNote(lunch)));
      }}/>
      <Action kind="primary" label="Back to lunch" press={toggleSign}/>
    </ScrollView>
  );

  return (
    <ScrollView key={joined ? "joined" : "preview"} contentContainerStyle={s.body}>
      <View style={s.row}>
        <Action label="‹ Back" press={back}/>
        <Text style={s.kicker}>{host ? "You’re hosting" : joined ? "You’re going" : [lunch.category, lunch.mood].filter(Boolean).join(" · ")}</Text>
      </View>
      <Text accessibilityRole="header" style={s.title}>{lunch.title}</Text>
      <Text style={s.text}>{time} · {lunch.location}</Text>
      <View style={s.stack}>
        <Text style={s.h2}>Meet by the {spot.name.toLowerCase()} · {venue.floor}</Text>
        <Text style={s.text}>{spot.directions}</Text>
      </View>
      {joined && <Action label={`${sign.glyph}  Show ${sign.name.toLowerCase()} sign`} kind="primary" press={toggleSign}/>}
      {joined && <View style={s.stack}>
        <Text style={s.note}>Share your arrival</Text>
        <View style={s.row}>
          {arrivals.map(status => {
            const active = rooms.reply?.statuses.you === status;
            return <Action key={status} label={status} selected={active} kind="outline"
              press={() => rooms.act(lunch, { op: "arrival", status: active ? "" : status })}/>;
          })}
        </View>
      </View>}
      {rooms.error && <Text style={s.note}>{rooms.error}</Text>}
      {joined && <LunchDNA lunch={lunch} state={state}/>}
      {venue.hasTableMap && lunch.tableNumber && <TableMap tableNumber={lunch.tableNumber}/>}
      {!joined && lunch.newcomers && <Text style={s.note}>First time? You’ll be warmly welcomed. This table saves a seat for new faces.</Text>}
      {joined && <Chat lunch={lunch} rooms={rooms}/>}
      {joined ? <View style={s.stack}>
        <Action label={showArrival ? "Hide group details" : `View arrivals · ${lunch.members.length} of ${lunch.capacity} going`}
          press={() => setShowArrival(!showArrival)}/>
        {showArrival && <>
          <Text style={s.note}>Hosted by {host ? "you" : lunch.host.name} · {lunch.languages.join(", ")}</Text>
          {lunch.members.map(m => <Text style={s.text} key={m.id}>
            {m.id === DEMO_USER.id ? "You" : m.name} · {rooms.reply?.statuses[m.id] ?? "—"}
          </Text>)}
          {!!lunch.description && <Text style={s.text}>{lunch.description}</Text>}
        </>}
      </View> : state.blind ? <>
        <Text style={s.text}>Meet your group after joining</Text>
        <Text style={s.note}>{lunch.members.length} of {lunch.capacity} going · {lunch.languages.join(", ")}</Text>
      </> : <>
        <People lunch={lunch}/>
        <Text style={s.note}>Hosted by {lunch.host.name} · {lunch.languages.join(", ")}</Text>
      </>}
      {(!joined || showArrival) && !!lunch.tags?.length && <Text style={s.note}>Interests: {lunch.tags.join(", ")}</Text>}
      {!joined && !!lunch.description && <Text style={s.text}>{lunch.description}</Text>}
      {dates.length > 1 && (
        <View style={s.stack}>
          <Action label={datesOpen ? "Hide dates" : `${lunch.series?.frequency} · See ${dates.length} dates`}
            press={() => setDatesOpen(!datesOpen)}/>
          {datesOpen && dates.map(date => (
            <Text key={date.id} style={s.note}>{friendlyDate(date.date)} · {date.time} · {lunchMeeting(date).name}
              {attending(date) ? "  ✓" : ""}</Text>
          ))}
        </View>
      )}
      {!joined && lunch.waitlist ? (
        <View style={s.stack}>
          <Text style={s.text}>{lunch.waitlist.offered ? "A seat is yours if you want it." :
            "You’re #" + lunch.waitlist.position + " on the waitlist."}</Text>
          {lunch.waitlist.offered && (blocked ? <Text style={s.note}>{blocked}</Text> :
            <Action label="Accept seat" kind="primary" press={() => join(false)}/>)}
          <Action label={lunch.waitlist.offered ? "Decline seat" : "Leave waitlist"} kind="outline"
            press={() => rooms.act(lunch, { op: "withdraw" })}/>
          {canRelease(lunch) && <Action label="Simulate a cancellation" press={() => rooms.act(lunch, { op: "release" })}/>}
        </View>
      ) : !joined && (lunch.reserved || lunch.members.length >= lunch.capacity) && !hasOverlap(state.lobbies, lunch, [DEMO_USER.id]) ? (
        <View style={s.stack}>
          <Text style={s.note}>Full for now. We’ll offer seats in order under My lunches.</Text>
          <Action label="Join waitlist" kind="primary" press={() => rooms.act(lunch, { op: "wait" })}/>
        </View>
      ) : !joined ? blocked ? <Text style={s.text}>{blocked}</Text> : (
        <>
          {lunch.capacity - lunch.members.length >= 2 &&
            <BringFriend state={state} lunch={lunch} code={code} onJoined={next => void rooms.book(next)}/>}
          <Action kind="primary" label={dates.length > 1 ? "Join this date only" : "Join lunch"} press={() => join(false)}/>
          {dates.length > 1 && <Action kind="outline" label={`Join all ${dates.length} dates`} press={() => join(true)}/>}
        </>
      ) : (
        <>
          {booked < dates.length && <Action kind="outline" label={`Join remaining dates (${dates.length - booked})`} press={() => join(true)}/>}
          <Action kind="outline" label={inviting ? "Hide invitations" : "Invite friends"} press={() => setInviting(!inviting)}/>
          {inviting && (
            <View style={s.stack}>
              {canOffer(lunch) && <Action kind="outline" label={rooms.reply?.broadcasting ? "Stop offering seats" : "Invite students free now"}
                press={() => rooms.act(lunch, { op: "broadcast", selected: !rooms.reply?.broadcasting })}/>}
              <PlusOne key={lunch.id} lunch={lunch} rooms={rooms}/>
              {rooms.url && !rooms.error ? <InviteQR url={rooms.url}/> :
                <Action label={rooms.error ? "Reconnect QR invite" : "Create QR invite"} kind="outline" press={() => rooms.connect(lunch)}/>}
              <Text selectable style={s.h2}>Invite code · {lunch.inviteCode}</Text>
              <Text style={s.note}>Share a QR invite on the same Wi-Fi. Simulate friends’ replies below.</Text>
              {!friends.length && <Text style={s.text}>Add past lunch mates in Profile to invite them.</Text>}
              {friends.map(friend => {
                const invite = state.invitations.find(i => i.friendId === friend.id && i.lunchId === lunch.id);
                const reason = inviteBlock(state.lobbies, lunch, friend);
                return (
                  <View key={friend.id} style={s.row}>
                    <Text style={s.text}>{friend.name}</Text>
                    {invite?.status === "pending" ? [true, false].map(accept => (
                      <Action key={String(accept)} label={accept ? "Accept" : "Decline"} press={() => attempt(() => {
                        void rooms.book({ ...state, ...respondInvite(state.lobbies, state.invitations, invite, friend, accept) });
                      })}/>
                    )) : invite || reason ? <Text style={s.note}>{invite?.status ?? reason}</Text> :
                      <Action label="Invite" press={() => attempt(() => update({
                        ...state, invitations: sendInvite(state.lobbies, state.invitations, lunch, friend),
                      }))}/>}
                  </View>
                );
              })}
            </View>
          )}
          <Action kind="danger" label={verb + " this lunch"} press={() => confirmDeparture(false)}/>
          {booked > 1 && <Action kind="danger" label={`${verb} this and later dates (${booked})`} press={() => confirmDeparture(true)}/>}
        </>
      )}
    </ScrollView>
  );
}
