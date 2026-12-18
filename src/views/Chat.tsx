import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import { useTrip } from "../state/TripContext";
import { Avatar } from "../components/Avatar";
import { RichText } from "../components/RichText";
import { cx, fmtDay, fmtTime, ts } from "../lib/utils";
import ui from "../styles/ui.module.css";
import s from "./Chat.module.css";

export function Chat() {
  const { api, me, data, nameOf, act } = useTrip();
  const [text, setText] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const messages = [...data.messages].sort((a, b) => ts(a.created_at) - ts(b.created_at));

  // Keep the newest message in view, unless the reader has scrolled up.
  useLayoutEffect(() => {
    const el = list.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  async function send(e: FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setText("");
    stick.current = true;
    if (!(await act(() => api.insert("messages", { body })))) setText(body);
  }

  let lastDay = "";
  let lastAuthor = "";

  return (
    <div className={cx(ui.card, s.chat)}>
      <div
        ref={list}
        className={s.list}
        aria-live="polite"
        onScroll={(e) => {
          const el = e.currentTarget;
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
        }}
      >
        {!messages.length && <div className={ui.empty}>No messages yet. Say hei!</div>}
        {messages.map((m, i) => {
          const t = ts(m.created_at);
          const day = new Date(t).toDateString();
          const out = [];
          if (day !== lastDay) {
            out.push(
              <div key={"d" + m.id} className={s.daySep}>
                {fmtDay(new Date(t))}
              </div>,
            );
            lastDay = day;
            lastAuthor = "";
          }
          const next = messages[i + 1];
          const lastInRun = !next || next.author !== m.author || new Date(ts(next.created_at)).toDateString() !== day;
          const mine = m.author === me;
          if (m.author !== lastAuthor && !mine)
            out.push(
              <div key={"n" + m.id} className={s.name}>
                {nameOf(m.author)}
              </div>,
            );
          out.push(
            <div key={m.id} className={cx(s.msg, mine && s.me)} title={fmtTime(t)}>
              {!mine && <Avatar uid={m.author} small ghost={!lastInRun} />}
              <div className={s.bubble}>
                <RichText text={m.body} />
              </div>
            </div>,
          );
          lastAuthor = m.author;
          return out;
        })}
      </div>
      <form className={s.form} onSubmit={send}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Message the group" autoComplete="off" aria-label="Message" />
        <button className={ui.btn} type="submit">
          Send
        </button>
      </form>
    </div>
  );
}
