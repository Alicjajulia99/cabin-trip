import { useEffect, useState } from "react";

export const TAB_IDS = ["feed", "chat", "plan", "bring", "info", "crew"] as const;
export type TabId = (typeof TAB_IDS)[number];

const readTab = (): TabId => {
  const h = location.hash.slice(1);
  return (TAB_IDS as readonly string[]).includes(h) ? (h as TabId) : "feed";
};

/** The current tab, taken from the address bar (#feed, #chat …). */
export function useTab(): TabId {
  const [tab, setTab] = useState<TabId>(readTab);
  useEffect(() => {
    const on = () => setTab(readTab());
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);
  return tab;
}

export function useMediaQuery(query: string) {
  const [match, setMatch] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const mq = matchMedia(query);
    const on = () => setMatch(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return match;
}
