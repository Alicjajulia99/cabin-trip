import { useState, type FormEvent } from "react";
import { useTrip } from "../state/TripContext";
import { Avatar } from "../components/Avatar";
import { RichText } from "../components/RichText";
import { cx, ts } from "../lib/utils";
import ui from "../styles/ui.module.css";
import s from "./Bring.module.css";

export function Bring() {
  const { api, me, data, nameOf, act } = useTrip();
  const [item, setItem] = useState("");
  const items = [...data.bring].sort((a, b) => Number(a.done) - Number(b.done) || ts(a.created_at) - ts(b.created_at));
  const claimed = items.filter((b) => b.who).length;

  async function add(e: FormEvent) {
    e.preventDefault();
    const text = item.trim();
    if (!text) return;
    setItem("");
    if (!(await act(() => api.insert("bring", { item: text })))) setItem(text);
  }

  return (
    <>
      <div className={ui.secHead}>
        <h2>Who brings what</h2>
        {items.length > 0 && (
          <span className={ui.muted}>
            {claimed} of {items.length} claimed
          </span>
        )}
      </div>
      <div className={s.meter}>
        <i style={{ width: items.length ? `${(claimed / items.length) * 100}%` : 0 }} />
      </div>
      <form className={s.form} onSubmit={add}>
        <input value={item} onChange={(e) => setItem(e.target.value)} placeholder="Firewood, coffee, a speaker, playing cards…" aria-label="Item" />
        <button className={ui.btn} type="submit">
          Add
        </button>
      </form>
      <div className={s.items}>
        {!items.length && <div className={cx(ui.card, ui.empty)}>Add the shared stuff here so nobody brings three speakers and no firewood.</div>}
        {items.map((b) => (
          <div key={b.id} className={cx(ui.card, s.item, b.done && s.done)}>
            <input
              type="checkbox"
              checked={b.done}
              onChange={(e) => act(() => api.update("bring", { id: b.id }, { done: e.target.checked }))}
              aria-label={`Packed: ${b.item}`}
            />
            <span className={s.text}>
              <RichText text={b.item} />
            </span>
            {b.who ? (
              <span className={s.by}>
                <Avatar uid={b.who} small />
                {b.who === me ? "You" : nameOf(b.who)}
                {b.who === me && (
                  <button className={ui.link} onClick={() => act(() => api.update("bring", { id: b.id }, { who: null }))}>
                    undo
                  </button>
                )}
              </span>
            ) : (
              <button className={cx(ui.btn, ui.berry, s.claim)} onClick={() => act(() => api.update("bring", { id: b.id }, { who: me }), "Thanks! It's yours")}>
                I'll bring it
              </button>
            )}
            <button className={ui.link} onClick={() => act(() => api.remove("bring", { id: b.id }))} aria-label={`Remove ${b.item}`}>
              ×
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
