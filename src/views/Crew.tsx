import { useTrip } from "../state/TripContext";
import { Avatar } from "../components/Avatar";
import { cx } from "../lib/utils";
import type { Rsvp } from "../types";
import ui from "../styles/ui.module.css";
import s from "./Crew.module.css";

const CHOICES: [Rsvp, string][] = [
  ["going", "I'm in"],
  ["maybe", "Maybe"],
  ["no", "Can't make it"],
];
const GROUPS: [Rsvp | null, string][] = [
  ["going", "Coming"],
  ["maybe", "Maybe"],
  ["no", "Can't make it"],
  [null, "Haven't answered"],
];

export function Crew() {
  const { api, me, data, act, openAuth } = useTrip();
  const mine = data.members.find((m) => m.uid === me);

  async function logOut() {
    await api.logOut();
    location.reload();
  }

  return (
    <>
      <div className={ui.secHead}>
        <h2>The crew</h2>
        <div className={ui.row}>
          <button className={cx(ui.btn, ui.ghost)} onClick={() => openAuth("rename")}>
            Change my name
          </button>
          {!api.demo && (
            <button className={cx(ui.btn, ui.ghost)} onClick={logOut}>
              Log out
            </button>
          )}
        </div>
      </div>
      <div className={cx(ui.card, s.rsvp)}>
        <p>Are you coming?</p>
        <div className={ui.row}>
          {CHOICES.map(([status, label]) => (
            <button
              key={status}
              className={cx(ui.btn, ui.ghost, mine?.status === status && ui.on)}
              onClick={() => act(() => api.update("members", { uid: me }, { status }), "Got it!")}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className={s.groups}>
        {GROUPS.map(([status, label]) => {
          const list = data.members.filter((m) => (m.status ?? null) === status);
          if (!list.length) return null;
          return (
            <div key={label} className={ui.card}>
              <h3>
                {label} · <span className={s.count}>{list.length}</span>
              </h3>
              <ul className={s.list}>
                {list.map((m) => (
                  <li key={m.uid}>
                    <Avatar uid={m.uid} />
                    {m.name}
                    {m.uid === me && <span className={ui.muted}>(you)</span>}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </>
  );
}
