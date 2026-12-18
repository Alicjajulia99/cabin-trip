import { useState, type FormEvent } from "react";
import { useTrip } from "../state/TripContext";
import { cx, daysBetween, fmtLong, parseDay } from "../lib/utils";
import type { PlanItem } from "../types";
import ui from "../styles/ui.module.css";
import s from "./Plan.module.css";

const byTime = (a: PlanItem, b: PlanItem) => (a.day + (a.time || "99")).localeCompare(b.day + (b.time || "99"));

export function Plan() {
  const { api, data, nameOf, act } = useTrip();
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!day || !title.trim()) return;
    const ok = await act(
      () => api.insert("plan", { day, time: time || null, title: title.trim(), note: note.trim() || null }),
      "Added to the plan",
    );
    if (ok) {
      setTime("");
      setTitle("");
      setNote("");
    }
  }

  const groups = new Map<string, PlanItem[]>();
  for (const p of [...data.plan].sort(byTime)) groups.set(p.day, [...(groups.get(p.day) ?? []), p]);
  const start = parseDay(data.info.start_date);

  return (
    <>
      <div className={ui.secHead}>
        <h2>The plan</h2>
      </div>
      <form className={cx(ui.card, ui.formGrid)} onSubmit={add}>
        <label>
          Day
          <input type="date" value={day} onChange={(e) => setDay(e.target.value)} required />
        </label>
        <label>
          Time
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
        <label className={ui.span}>
          What's happening
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Sauna and a dip in the lake" required />
        </label>
        <label className={ui.span}>
          Details
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Who, where, what to bring (optional)" />
        </label>
        <button className={ui.btn} type="submit">
          Add to plan
        </button>
      </form>

      {!data.plan.length && (
        <div className={cx(ui.card, ui.empty)}>Nothing planned yet. Add the first thing: arrival dinner, ski day, sauna, quiz night…</div>
      )}
      {[...groups].map(([d, items]) => {
        const date = parseDay(d);
        const n = start && date ? daysBetween(start, date) + 1 : 0;
        return (
          <div key={d} className={s.day}>
            <div className={s.dayHead}>
              <h3>{date ? fmtLong(date) : d}</h3>
              {n > 0 && <span className={s.dayN}>Day {n}</span>}
            </div>
            <div className={s.timeline}>
              {items.map((p) => (
                <div key={p.id} className={cx(ui.card, s.event)}>
                  <time>{p.time || "—"}</time>
                  <div className={s.grow}>
                    <div className={s.title}>{p.title}</div>
                    {p.note && <div className={s.note}>{p.note}</div>}
                    <div className={ui.muted}>Added by {nameOf(p.author)}</div>
                  </div>
                  <button className={ui.link} onClick={() => act(() => api.remove("plan", { id: p.id }))} aria-label={`Remove ${p.title}`}>
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}
