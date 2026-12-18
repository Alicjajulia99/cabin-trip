import { useState, type FormEvent } from "react";
import { useTrip } from "../state/TripContext";
import { Avatar } from "../components/Avatar";
import { RichText } from "../components/RichText";
import { cx, ts } from "../lib/utils";
import type { PollOption, Post } from "../types";
import ui from "../styles/ui.module.css";
import s from "./Poll.module.css";

/** Voting, suggestions and a shopping list per option. Shown inside a poll post. */
export function Poll({ post }: { post: Post }) {
  const { api, me, data, act } = useTrip();
  const [openList, setOpenList] = useState<string | null>(null);
  const [newOption, setNewOption] = useState("");
  const [confirmPick, setConfirmPick] = useState<string | null>(null);

  const options = data.poll_options.filter((o) => o.post_id === post.id).sort((a, b) => ts(a.created_at) - ts(b.created_at));
  const votes = data.poll_votes.filter((v) => v.post_id === post.id);
  const voters = new Set(votes.map((v) => v.author)).size;
  const maxVotes = Math.max(1, ...options.map((o) => votes.filter((v) => v.option_id === o.id).length));
  const isAuthor = post.author === me;
  const closed = !!post.closed;

  function vote(o: PollOption) {
    if (closed) return;
    const mine = votes.filter((v) => v.author === me);
    const has = mine.some((v) => v.option_id === o.id);
    act(async () => {
      if (has) return api.remove("poll_votes", { option_id: o.id, author: me });
      if (!post.multi) for (const v of mine) await api.remove("poll_votes", { option_id: v.option_id, author: me });
      await api.insert("poll_votes", { option_id: o.id, post_id: post.id });
    });
  }

  function pick(o: PollOption) {
    if (confirmPick !== o.id) return setConfirmPick(o.id);
    const items = data.option_items.filter((i) => i.option_id === o.id);
    act(
      async () => {
        await api.update("posts", { id: post.id }, { closed: true, winner: o.id });
        for (const i of items) await api.insert("bring", { item: `${i.item} (${o.label})` });
      },
      items.length ? `${o.label} it is! ${items.length} ${items.length === 1 ? "thing" : "things"} added to the Bring list` : `${o.label} it is!`,
    );
    setConfirmPick(null);
  }

  async function suggest(e: FormEvent) {
    e.preventDefault();
    const label = newOption.trim();
    if (!label) return;
    setNewOption("");
    if (!(await act(() => api.insert("poll_options", { post_id: post.id, label })))) setNewOption(label);
  }

  return (
    <div className={s.poll}>
      <p className={s.how}>
        {closed ? "Poll closed" : post.multi ? "Pick as many as you like" : "Pick one"} · {voters} {voters === 1 ? "vote" : "votes"}
      </p>
      <div className={s.options}>
        {options.map((o) => {
          const v = votes.filter((x) => x.option_id === o.id);
          const mine = v.some((x) => x.author === me);
          const won = post.winner === o.id;
          const items = data.option_items.filter((i) => i.option_id === o.id);
          const listOpen = openList === o.id;
          return (
            <div key={o.id} className={cx(s.option, won && s.won, closed && !won && s.lost)}>
              <button className={cx(s.voteRow, mine && s.mine)} onClick={() => vote(o)} disabled={closed} aria-pressed={mine}>
                <span className={s.bar} style={{ width: `${(v.length / maxVotes) * 100}%` }} />
                <span className={s.check} aria-hidden="true">
                  {mine ? "✓" : ""}
                </span>
                <span className={s.label}>{o.label}</span>
                {won && <span className={s.badge}>Chosen</span>}
                <span className={s.count}>{v.length}</span>
              </button>
              <div className={s.meta}>
                <span className={s.voters}>
                  {v.slice(0, 8).map((x) => (
                    <Avatar key={x.author} uid={x.author} small />
                  ))}
                </span>
                <button className={ui.link} onClick={() => setOpenList(listOpen ? null : o.id)} aria-expanded={listOpen}>
                  What to buy · {items.length}
                </button>
                {isAuthor && !closed && (
                  <button className={cx(ui.link, s.pick)} onClick={() => pick(o)}>
                    {confirmPick === o.id ? "Tap again to confirm" : "We're going with this"}
                  </button>
                )}
                {!closed && (o.author === me || isAuthor) && !v.length && (
                  <button className={ui.link} onClick={() => act(() => api.remove("poll_options", { id: o.id }))} aria-label={`Remove ${o.label}`}>
                    ×
                  </button>
                )}
              </div>
              {listOpen && <Shopping option={o} />}
            </div>
          );
        })}
      </div>
      {!closed && (
        <form className={s.suggest} onSubmit={suggest}>
          <input value={newOption} onChange={(e) => setNewOption(e.target.value)} placeholder="Suggest another option…" aria-label="Suggest an option" />
          <button className={cx(ui.btn, ui.ghost)} type="submit">
            Add
          </button>
        </form>
      )}
      {closed && isAuthor && (
        <button className={ui.link} onClick={() => act(() => api.update("posts", { id: post.id }, { closed: false, winner: null }), "Poll reopened")}>
          Reopen poll
        </button>
      )}
    </div>
  );
}

function Shopping({ option }: { option: PollOption }) {
  const { api, data, act } = useTrip();
  const [text, setText] = useState("");
  const items = data.option_items.filter((i) => i.option_id === option.id).sort((a, b) => ts(a.created_at) - ts(b.created_at));

  async function add(e: FormEvent) {
    e.preventDefault();
    const item = text.trim();
    if (!item) return;
    setText("");
    if (!(await act(() => api.insert("option_items", { option_id: option.id, post_id: option.post_id, item })))) setText(item);
  }

  return (
    <div className={s.shopping}>
      {items.length ? (
        <ul>
          {items.map((i) => (
            <li key={i.id}>
              <span>
                <RichText text={i.item} />
              </span>
              <button className={ui.link} onClick={() => act(() => api.remove("option_items", { id: i.id }))} aria-label={`Remove ${i.item}`}>
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className={ui.muted}>Nothing yet. What would we need for {option.label.toLowerCase()}?</p>
      )}
      <form className={s.suggest} onSubmit={add}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add an ingredient or thing to buy…" aria-label={`Add to ${option.label} shopping list`} />
        <button className={cx(ui.btn, ui.ghost)} type="submit">
          Add
        </button>
      </form>
    </div>
  );
}
