import { Fragment, useRef, useState, type FormEvent } from "react";
import { useTrip } from "../state/TripContext";
import { RichText } from "../components/RichText";
import { LinkInserter } from "../components/LinkInserter";
import { cx, daysBetween, fmtDay, parseDay } from "../lib/utils";
import type { Info as InfoData } from "../types";
import ui from "../styles/ui.module.css";
import s from "./Info.module.css";

type Key = keyof InfoData;
const FIELDS: { key: Key; label: string; type?: string; placeholder?: string; span?: boolean; area?: boolean }[] = [
  { key: "name", label: "Trip name", placeholder: "Hyttetur 2027", span: true },
  { key: "start_date", label: "Arrive", type: "date" },
  { key: "end_date", label: "Leave", type: "date" },
  { key: "place", label: "Cabin or place", placeholder: "Hemsedal" },
  { key: "address", label: "Address" },
  { key: "map_url", label: "Map link", type: "url", placeholder: "https://maps.app.goo.gl/…", span: true },
  { key: "checkin", label: "Check-in", placeholder: "Friday from 16:00" },
  { key: "checkout", label: "Check-out", placeholder: "Sunday by 12:00" },
  { key: "cost", label: "Cost per person", placeholder: "1 450 kr" },
  { key: "pay_to", label: "Pay to", placeholder: "Vipps to …" },
  { key: "notes", label: "Getting there, parking, house rules, Wi‑Fi…", span: true, area: true },
];

function InfoForm({ onDone }: { onDone: () => void }) {
  const { api, data, act, toast } = useTrip();
  const [form, setForm] = useState<Record<string, string>>(() =>
    Object.fromEntries(FIELDS.map((f) => [f.key, (data.info[f.key] as string) || ""])),
  );
  const notesRef = useRef<HTMLTextAreaElement>(null);

  async function save(e: FormEvent) {
    e.preventDefault();
    const out: InfoData = {};
    for (const f of FIELDS) out[f.key] = form[f.key].trim() || null;
    if (out.map_url && !/^https:\/\//.test(out.map_url)) return toast("Map link must start with https://");
    if (await act(() => api.saveInfo(out), "Info saved")) onDone();
  }

  return (
    <form className={cx(ui.card, ui.formGrid)} onSubmit={save}>
      {FIELDS.map((f) => (
        <Fragment key={f.key}>
          <label className={cx(f.span && ui.span)}>
            {f.label}
            {f.area ? (
              <textarea ref={notesRef} rows={6} value={form[f.key]} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
            ) : (
              <input type={f.type || "text"} value={form[f.key]} placeholder={f.placeholder} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
            )}
          </label>
          {f.area && (
            <div className={ui.span}>
              <LinkInserter target={notesRef} value={form[f.key]} onChange={(v) => setForm((cur) => ({ ...cur, [f.key]: v }))} />
            </div>
          )}
        </Fragment>
      ))}
      <div className={cx(ui.row, ui.span)}>
        <button className={ui.btn} type="submit">
          Save
        </button>
        <button className={cx(ui.btn, ui.ghost)} type="button" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export function Info() {
  const { data } = useTrip();
  const [editing, setEditing] = useState(false);
  const i = data.info;
  const start = parseDay(i.start_date);
  const end = parseDay(i.end_date);
  const hasAny = start || i.place || i.address || i.checkin || i.checkout || i.cost || i.pay_to || i.notes;

  return (
    <>
      <div className={ui.secHead}>
        <h2>Good to know</h2>
        {!editing && (
          <button className={cx(ui.btn, ui.ghost)} onClick={() => setEditing(true)}>
            Edit info
          </button>
        )}
      </div>
      {editing ? (
        <InfoForm onDone={() => setEditing(false)} />
      ) : (
        <div className={s.grid}>
          {!hasAny && (
            <div className={cx(ui.card, ui.empty, ui.span)}>
              No info yet. Tap <b>Edit info</b> to add dates, address, cost and the rest.
            </div>
          )}
          {start && (
            <div className={ui.card}>
              <h3>When</h3>
              <div className={s.big}>
                {fmtDay(start)}
                {end ? " – " + fmtDay(end) : ""}
              </div>
              {end && <div className={ui.muted}>{daysBetween(start, end)} nights</div>}
            </div>
          )}
          {(i.place || i.address) && (
            <div className={ui.card}>
              <h3>Where</h3>
              <div className={s.big}>{i.place}</div>
              <div className={ui.pre}>{i.address}</div>
              {i.map_url && /^https:\/\//.test(i.map_url) && (
                <p className={s.mapLink}>
                  <a href={i.map_url} target="_blank" rel="noopener noreferrer">
                    Open in maps ↗
                  </a>
                </p>
              )}
            </div>
          )}
          {(i.checkin || i.checkout) && (
            <div className={ui.card}>
              <h3>Check-in / out</h3>
              <div>
                In: <b>{i.checkin || "—"}</b>
              </div>
              <div>
                Out: <b>{i.checkout || "—"}</b>
              </div>
            </div>
          )}
          {(i.cost || i.pay_to) && (
            <div className={ui.card}>
              <h3>Cost</h3>
              <div className={s.big}>{i.cost}</div>
              {i.pay_to && <div>{i.pay_to}</div>}
            </div>
          )}
          {i.notes && (
            <div className={cx(ui.card, ui.span)}>
              <h3>Good to know</h3>
              <div className={ui.pre}>
                <RichText text={i.notes} />
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
