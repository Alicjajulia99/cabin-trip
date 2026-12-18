import { useRef, useState, type FormEvent } from "react";
import { useTrip } from "../state/TripContext";
import { RichText } from "../components/RichText";
import { LinkInserter } from "../components/LinkInserter";
import { cx, daysBetween, fmtLong, parseDay } from "../lib/utils";
import type { PlanItem } from "../types";
import ui from "../styles/ui.module.css";
import s from "./Plan.module.css";

const byTime = (a: PlanItem, b: PlanItem) => (a.day + (a.time || "99")).localeCompare(b.day + (b.time || "99"));

/** One plan item. Tap Edit to change day, time, title or details in place. */
function PlanEvent({ item }: { item: PlanItem }) {
  const { api, nameOf, act } = useTrip();
  const [editing, setEditing] = useState(false);
  const [day, setDay] = useState(item.day);
  const [time, setTime] = useState(item.time || "");
  const [title, setTitle] = useState(item.title);
  const [note, setNote] = useState(item.note || "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const noteRef = useRef<HTMLTextAreaElement>(null);

  function startEdit() {
    setDay(item.day);
    setTime(item.time || "");
    setTitle(item.title);
    setNote(item.note || "");
    setEditing(true);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!day || !title.trim()) return;
    const ok = await act(
      () => api.update("plan", { id: item.id }, { day, time: time || null, title: title.trim(), note: note.trim() || null }),
      "Plan updated",
    );
    if (ok) setEditing(false);
  }

  if (editing)
    return (
      <form className={cx(ui.card, ui.formGrid, s.editForm)} onSubmit={save}>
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
          <input value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus />
        </label>
        <label className={ui.span}>
          Details
          <textarea ref={noteRef} rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <div className={ui.span}>
          <LinkInserter target={noteRef} value={note} onChange={setNote} />
        </div>
        <div className={cx(ui.row, ui.span)}>
          <button className={ui.btn} type="submit">
            Save
          </button>
          <button className={cx(ui.btn, ui.ghost)} type="button" onClick={() => setEditing(false)}>
            Cancel
          </button>
          <button
            className={cx(ui.link, s.delete)}
            type="button"
            onClick={() => (confirmDelete ? act(() => api.remove("plan", { id: item.id }), "Removed from the plan") : setConfirmDelete(true))}
          >
            {confirmDelete ? "Tap again to delete" : "Delete"}
          </button>
        </div>
      </form>
    );

  return (
    <div className={cx(ui.card, s.event)}>
      <time>{item.time || "—"}</time>
      <div className={s.grow}>
        <div className={s.title}>{item.title}</div>
        {item.note && (
          <div className={s.note}>
            <RichText text={item.note} />
          </div>
        )}
        <div className={ui.muted}>Added by {nameOf(item.author)}</div>
      </div>
      <button className={ui.link} onClick={startEdit} aria-label={`Edit ${item.title}`}>
        Edit
      </button>
    </div>
  );
}

export function Plan() {
  const { api, data, act } = useTrip();
  const [day, setDay] = useState("");
  const [time, setTime] = useState("");
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const noteRef = useRef<HTMLInputElement>(null);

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
          <input ref={noteRef} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Who, where, what to bring (optional)" />
        </label>
        <div className={ui.span}>
          <LinkInserter target={noteRef} value={note} onChange={setNote} />
        </div>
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
                <PlanEvent key={p.id} item={p} />
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}
