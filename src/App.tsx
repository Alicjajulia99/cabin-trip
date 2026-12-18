import { useEffect, useRef, type ComponentType } from "react";
import { useTrip } from "./state/TripContext";
import { useTab, type TabId } from "./lib/hooks";
import { Hero } from "./components/Hero";
import { Tabs } from "./components/Tabs";
import { AuthModal } from "./components/AuthModal";
import { Toast } from "./components/Toast";
import { Feed } from "./views/Feed";
import { Chat } from "./views/Chat";
import { Plan } from "./views/Plan";
import { Bring } from "./views/Bring";
import { Info } from "./views/Info";
import { Crew } from "./views/Crew";
import ui from "./styles/ui.module.css";
import s from "./App.module.css";

const VIEWS: Record<TabId, ComponentType> = { feed: Feed, chat: Chat, plan: Plan, bring: Bring, info: Info, crew: Crew };

export default function App() {
  const { notice, data } = useTrip();
  const tab = useTab();
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);
  const View = VIEWS[tab];

  // Keep the browser tab title in sync with the trip name.
  useEffect(() => {
    document.title = data.info.name || "Cabin trip";
  }, [data.info.name]);

  // When switching tabs, scroll so the new section is in view.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const el = main.current;
    if (!el) return;
    const phone = innerWidth <= 720;
    const top = el.getBoundingClientRect().top + scrollY - (phone ? 0 : 70);
    if (phone || scrollY > top) scrollTo({ top, behavior: "smooth" });
  }, [tab]);

  return (
    <>
      <Hero />
      <Tabs current={tab} />
      {notice && (
        <div className={ui.wrap}>
          <div className={s.banner}>{notice}</div>
        </div>
      )}
      <main ref={main} className={`${ui.wrap} ${s.main}`}>
        <div key={tab} className={s.view}>
          <View />
        </div>
      </main>
      <AuthModal />
      <Toast />
    </>
  );
}
