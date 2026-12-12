import { seriesFrom } from "./series";
import { ArrowRight, Mail, UserPlus } from "lucide-react";
import { friendlyDate, meetingPoint, timeEnd, type Lobby, type Member } from "../packages/lunch-core/src/index";
import { invitationLunch, inviteBlock, type FriendInvite } from "./invitations";
import "./invitations.css";

type InviteProps = {
  friends: Member[];
  lobbies: Lobby[];
  invites: FriendInvite[];
};

const labels = { pending: "Invited", accepted: "Accepted", declined: "Declined" };

export function InviteFriends({ lunch, friends, lobbies, invites, onInvite, onOpenFriends }: InviteProps & {
  lunch: Lobby;
  onInvite: (friendId: string) => void;
  onOpenFriends?: () => void;
}) {
  const sent = invites.filter(({ lunchId }) => lunchId === lunch.id);
  return (
    <section className="friend-invites">
      <h3><UserPlus size={16} /> Invite friends</h3>
      <p>{friends.length
        ? "Friends can reply in the demo inbox in this browser."
        : "Add a past lunch-mate in Friends to invite them to this lunch."}</p>
      <ul className="friend-rows">
        {friends.map((friend) => {
          const invite = sent.find(({ friendId }) => friendId === friend.id);
          const status = invite ? labels[invite.status] : inviteBlock(lobbies, lunch, friend);
          return (
            <li key={friend.id}>
              {friend.avatar ? <img src={`/avatar-${friend.avatar}.jpg`} alt="" className="avatar small" /> :
                <span className="avatar avatar-fallback small">{friend.name[0]}</span>}
              {friend.name}
              {status ? <span role="status">{status}</span> : (
                <button type="button" className="button secondary" onClick={() => onInvite(friend.id)}
                  aria-label={`Invite ${friend.name}`}>Invite</button>
              )}
            </li>
          );
        })}
      </ul>
      {onOpenFriends && (
        <button type="button" className="text-button" onClick={onOpenFriends}>
          {sent.length ? "Open demo inbox" : "Manage friends"} <ArrowRight size={14} />
        </button>
      )}
    </section>
  );
}

export function FriendInbox({ friends, lobbies, invites, onRespond }: InviteProps & {
  onRespond: (invite: FriendInvite, accept: boolean, regular?: boolean) => void;
}) {
  const entries = invites.flatMap((invite) => {
    const friend = friends.find(({ id }) => id === invite.friendId);
    const lunch = invitationLunch(lobbies, invite.lunchId);
    return friend && lunch ? [{ friend, lunch, invite }] : [];
  }).reverse();
  if (!entries.length) return null;
  return (
    <section className="friend-invites">
      <h3><Mail size={16} /> Demo inbox</h3>
      <p>Reply as your friend. These invitations stay in this browser.</p>
      {entries.map(({ invite, lunch, friend }) => {
        const dates = seriesFrom(lobbies, lunch);
        const blocked = inviteBlock(lobbies, lunch, friend);
        return (
          <article key={`${lunch.id}-${friend.id}`} className="friend-letter">
            <h4>For {friend.name} · {lunch.title}</h4>
            <p>{friendlyDate(lunch.date)}, {lunch.time}–{timeEnd(lunch.time)} · {meetingPoint(lunch)}</p>
            {invite.status === "pending" && dates.length > 1 && (
              <details>
                <summary>See all {dates.length} dates</summary>
                {dates.map(date => <p key={date.id}>{friendlyDate(date.date)} · {date.time} · {meetingPoint(date)}</p>)}
              </details>
            )}
            {invite.status === "pending" ? (
              <div>
                {blocked ? <span>{blocked}</span> : (
                  <button type="button" className="button primary" onClick={() => onRespond(invite, true)}
                    aria-label={`Accept as ${friend.name}`}>{dates.length > 1 ? "This date only" : "Accept"}</button>
                )}
                {!blocked && dates.length > 1 && (
                  <button type="button" className="button secondary" onClick={() => onRespond(invite, true, true)}
                    aria-label={`Accept all ${dates.length} dates as ${friend.name}`}>All {dates.length} dates</button>
                )}
                <button type="button" className="button secondary" onClick={() => onRespond(invite, false)}
                  aria-label={`Decline as ${friend.name}`}>Decline</button>
              </div>
            ) : <span role="status">{labels[invite.status]}</span>}
          </article>
        );
      })}
    </section>
  );
}
