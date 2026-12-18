import type { ReactNode } from "react";
import { useTrip } from "../state/TripContext";
import { TAB_IDS, type TabId } from "../lib/hooks";
import { cx } from "../lib/utils";
import s from "./Tabs.module.css";

const LABELS: Record<TabId, string> = { feed: "Feed", chat: "Chat", plan: "Plan", bring: "Bring", info: "Info", crew: "Crew" };

const ICONS: Record<TabId, ReactNode> = {
  feed: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  plan: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  bring: (
    <>
      <path d="M5 9h14l-1 12H6z" />
      <path d="M9 9V7a3 3 0 0 1 6 0v2" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v6M12 7.5v.5" />
    </>
  ),
  crew: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5" />
      <circle cx="17.5" cy="9" r="2.5" />
      <path d="M17 14c2.4 0 4 1.6 4.5 4.5" />
    </>
  ),
};

export function Tabs({ current }: { current: TabId }) {
  const { data } = useTrip();
  const badge: Partial<Record<TabId, number>> = { bring: data.bring.filter((b) => !b.who).length };

  return (
    <nav className={s.tabs} aria-label="Sections">
      <div className={s.inner}>
        {TAB_IDS.map((id) => (
          <a key={id} href={`#${id}`} className={cx(s.tab, id === current && s.on)} aria-current={id === current ? "page" : undefined}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {ICONS[id]}
            </svg>
            {LABELS[id]}
            {!!badge[id] && <span className={s.badge}>{badge[id]}</span>}
          </a>
        ))}
      </div>
    </nav>
  );
}
