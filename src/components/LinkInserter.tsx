import { useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { cx } from "../lib/utils";
import ui from "../styles/ui.module.css";
import s from "./LinkInserter.module.css";

type Field = HTMLInputElement | HTMLTextAreaElement;

interface Props {
  /** The text field the link goes into */
  target: RefObject<Field | null>;
  value: string;
  onChange: (value: string) => void;
}

/**
 * "Add link" button for a text field. Puts a link on a word ([word](address))
 * at the cursor. If text is selected first, that text becomes the link word.
 */
export function LinkInserter({ target, value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const range = useRef<[number, number]>([0, 0]);
  const urlInput = useRef<HTMLInputElement>(null);

  function openBox() {
    const el = target.current;
    const a = el?.selectionStart ?? value.length;
    const b = el?.selectionEnd ?? value.length;
    range.current = [a, b];
    setLabel(value.slice(a, b).trim());
    setUrl("");
    setOpen(true);
    setTimeout(() => urlInput.current?.focus(), 30);
  }

  function insert() {
    let address = url.trim().replace(/\s/g, "%20").replace(/\)/g, "%29");
    if (!address) return urlInput.current?.focus();
    if (!/^https?:\/\//i.test(address)) address = "https://" + address;
    const word = label.trim().replace(/[[\]]/g, "");
    const link = word ? `[${word}](${address})` : address;
    const [a, b] = range.current;
    const before = value.slice(0, a);
    const after = value.slice(b);
    const spaceBefore = before && !/\s$/.test(before) ? " " : "";
    const spaceAfter = after && !/^\s/.test(after) ? " " : "";
    const next = before + spaceBefore + link + spaceAfter + after;
    onChange(next);
    setOpen(false);
    const caret = (before + spaceBefore + link).length;
    setTimeout(() => {
      target.current?.focus();
      target.current?.setSelectionRange(caret, caret);
    }, 30);
  }

  // These fields sit inside another form: Enter adds the link instead of submitting that form.
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      insert();
    }
    if (e.key === "Escape") setOpen(false);
  };

  if (!open)
    return (
      <button type="button" className={cx(ui.link, s.toggle)} onClick={openBox}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
          <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
        </svg>
        Add link
      </button>
    );

  return (
    <div className={s.box} role="group" aria-label="Add a link">
      <label>
        Text to show
        <input value={label} onChange={(e) => setLabel(e.target.value)} onKeyDown={onKey} placeholder="e.g. the recipe (optional)" />
      </label>
      <label>
        Link address
        <input ref={urlInput} type="url" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={onKey} placeholder="https://…" />
      </label>
      <div className={s.actions}>
        <button type="button" className={ui.btn} onClick={insert}>
          Add link
        </button>
        <button type="button" className={cx(ui.btn, ui.ghost)} onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </div>
  );
}
