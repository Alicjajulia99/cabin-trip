import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "../config";
import { demoApi } from "../lib/demoApi";
import { supabaseApi } from "../lib/supabaseApi";
import { errorMessage } from "../lib/utils";
import { TABLES, type Api, type TableName, type Tables } from "../types";

export type AuthMode = "signup" | "login" | "word" | "forgot" | "reset" | "rename" | "demo";

interface TripState {
  api: Api;
  me: string | null;
  setMe: (uid: string | null) => void;
  data: Tables;
  /** Shown in the banner under the tabs (demo mode, connection problems). */
  notice: string | null;
  authMode: AuthMode | null;
  openAuth: (mode: AuthMode | null) => void;
  /** Close the login box and start loading/listening for data. */
  enter: () => void;
  nameOf: (uid: string | null | undefined) => string;
  photoUrls: Record<string, string>;
  /** Run a save action; shows a toast on success or failure. Returns true if it worked. */
  act: (fn: () => Promise<unknown>, okMessage?: string) => Promise<boolean>;
  toast: (message: string) => void;
  toastMessage: string | null;
}

const EMPTY: Tables = {
  members: [], info: {}, posts: [], comments: [], likes: [], messages: [], plan: [], bring: [],
  poll_options: [], poll_votes: [], option_items: [],
};
const Ctx = createContext<TripState | null>(null);

export function useTrip() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useTrip must be used inside <TripProvider>");
  return c;
}

export function TripProvider({ children }: { children: ReactNode }) {
  const [api] = useState<Api>(() => (SUPABASE_URL && SUPABASE_ANON_KEY ? supabaseApi(SUPABASE_URL, SUPABASE_ANON_KEY) : demoApi()));
  const [me, setMe] = useState<string | null>(null);
  const [data, setData] = useState<Tables>(EMPTY);
  const [notice, setNotice] = useState<string | null>(
    api.demo ? "Demo mode with sample data. Add your Supabase details in src/config.ts to make it live for the whole group." : null,
  );
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const timers = useRef<Partial<Record<TableName, number>>>({});
  const toastTimer = useRef<number | undefined>(undefined);
  const entered = useRef(false);
  const started = useRef(false);
  const recovering = useRef(false);

  const toast = useCallback((m: string) => {
    setToastMessage(m);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMessage(null), 3200);
  }, []);

  const reload = useCallback(
    async (t: TableName) => {
      try {
        const rows = await api.load(t);
        setData((d) => ({ ...d, [t]: rows }));
      } catch (e) {
        console.error(t, e);
      }
    },
    [api],
  );

  // Many changes can arrive at once; wait a moment and reload each table once.
  const queue = useCallback(
    (t: TableName | "*") => {
      const list = t === "*" ? TABLES : TABLES.includes(t) ? [t] : [];
      for (const x of list) {
        window.clearTimeout(timers.current[x]);
        timers.current[x] = window.setTimeout(() => reload(x), 120);
      }
    },
    [reload],
  );

  const enter = useCallback(() => {
    setAuthMode(null);
    if (!entered.current) {
      entered.current = true;
      api.subscribe(queue);
    }
    queue("*");
  }, [api, queue]);

  const act = useCallback(
    async (fn: () => Promise<unknown>, okMessage?: string) => {
      try {
        await fn();
        if (okMessage) toast(okMessage);
        return true;
      } catch (e) {
        console.error(e);
        toast("Couldn't save: " + (errorMessage(e) || "try again"));
        return false;
      }
    },
    [toast],
  );

  const nameOf = useCallback(
    (uid: string | null | undefined) => data.members.find((m) => m.uid === uid)?.name || "Someone",
    [data.members],
  );

  // Start: find out whether this browser is logged in and a member.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (/^#join=/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search + "#feed");
    if (!api.demo)
      api.onRecovery(() => {
        recovering.current = true;
        setAuthMode("reset");
      });
    (async () => {
      try {
        const r = await api.init();
        setMe(r.uid);
        if (recovering.current) setAuthMode("reset");
        else if (r.member) enter();
        else if (api.demo) setAuthMode("demo");
        else if (r.uid) setAuthMode("word");
        else setAuthMode("signup");
      } catch (e) {
        console.error(e);
        setNotice("Can't connect to the trip right now: " + errorMessage(e) + ". Check src/config.ts and your Supabase project.");
      }
    })();
  }, [api, enter]);

  // Fetch viewable links for any new photos.
  useEffect(() => {
    const need = data.posts.map((p) => p.image_path).filter((p): p is string => !!p && !photoUrls[p]);
    if (!need.length) return;
    api.urls(need).then((m) => setPhotoUrls((u) => ({ ...u, ...m })));
  }, [api, data.posts, photoUrls]);

  return (
    <Ctx.Provider
      value={{ api, me, setMe, data, notice, authMode, openAuth: setAuthMode, enter, nameOf, photoUrls, act, toast, toastMessage }}
    >
      {children}
    </Ctx.Provider>
  );
}
