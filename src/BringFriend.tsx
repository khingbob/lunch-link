import { useState } from "react";
import { toast } from "sonner";
import { inviteBlock, type Demo, type Lobby } from "./model";
import { joinPair, pairBlock, pairFriends } from "../packages/lunch-core/src/pair";
import "./invitations.css";

export function BringFriend({ state, lunch, code, onJoined }: {
  state: Demo; lunch: Lobby; code?: string; onJoined: (state: Demo) => void;
}) {
  const [selected, setSelected] = useState<string>();
  const blocked = pairBlock(state, lunch);
  const friends = pairFriends(state);
  const chosen = friends.find(friend => friend.id === selected);

  function join(friendId: string) {
    try {
      onJoined(joinPair(state, lunch.id, friendId, code));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Please check your lunch.");
    }
  }

  return (
    <details className="group-names" onToggle={event => {
      if (!event.currentTarget.open) setSelected(undefined);
    }}>
      <summary>Bring a friend</summary>
      <div className="friend-invites" style={{ marginTop: 0 }}>
        {blocked ? <p>{blocked}</p> : !friends.length ? (
          <p>Add a past lunch mate in Friends to join together.</p>
        ) : chosen ? (
          <>
            <p>Has {chosen.name} agreed to join you for this date only?</p>
            <div className="join-choices">
              <button type="button" className="button secondary" onClick={() => setSelected(undefined)}>Cancel</button>
              <button type="button" className="button primary" onClick={() => join(chosen.id)}>Yes, join together</button>
            </div>
          </>
        ) : (
          <ul className="friend-rows">
            {friends.map(friend => {
              const unavailable = inviteBlock(state.lobbies, lunch, friend);
              const reason = state.blind && unavailable ? "Unavailable" : unavailable;
              return (
                <li key={friend.id}>
                  {friend.name}
                  {reason ? <span>{reason}</span> : (
                    <button type="button" className="button secondary" aria-label={`Join with ${friend.name}`}
                      onClick={() => setSelected(friend.id)}>Join together</button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </details>
  );
}
