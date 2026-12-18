import { createClient } from "@supabase/supabase-js";
import type { Api, Info, Row, TableName, Tables } from "../types";
import { newId } from "./utils";

const ORDER: Partial<Record<TableName, [column: string, ascending: boolean, limit?: number]>> = {
  members: ["joined_at", true],
  posts: ["created_at", false, 200],
  comments: ["created_at", true, 2000],
  messages: ["created_at", false, 400],
  plan: ["day", true, 500],
  bring: ["created_at", true, 500],
  poll_options: ["created_at", true, 2000],
  option_items: ["created_at", true, 2000],
};

export function supabaseApi(url: string, key: string): Api {
  const sb = createClient(url, key);
  let myId: string | null = null;

  const ok = <T>({ data, error }: { data: T; error: unknown }): T => {
    if (error) throw error;
    return data;
  };

  const api: Api = {
    demo: false,

    async init() {
      let {
        data: { session },
      } = await sb.auth.getSession();
      // Sessions from the old "anonymous" version are dropped.
      if (session?.user?.is_anonymous) {
        await sb.auth.signOut();
        session = null;
      }
      if (!session) return { uid: null, member: false };
      myId = session.user.id;
      return { uid: myId, member: await api.isMember() };
    },

    async isMember() {
      if (!myId) return false;
      return !!ok(await sb.from("members").select("uid").eq("uid", myId).maybeSingle());
    },

    async signUp(email, password) {
      const { data, error } = await sb.auth.signUp({ email, password });
      if (error) {
        if (/already registered|already exists/i.test(error.message)) return api.logIn(email, password);
        throw error;
      }
      if (!data.session)
        throw new Error('Account created, but "Confirm email" is turned on in Supabase. Turn it off and log in.');
      myId = data.session.user.id;
      return myId;
    },

    async logIn(email, password) {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new Error(/invalid/i.test(error.message) ? "Wrong email or password." : error.message);
      myId = data.session.user.id;
      return myId;
    },

    async logOut() {
      await sb.auth.signOut();
      myId = null;
    },

    async forgot(email) {
      ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }));
    },

    async setPassword(password) {
      const { error } = await sb.auth.updateUser({ password });
      if (error) throw error;
    },

    onRecovery(cb) {
      sb.auth.onAuthStateChange((event) => {
        if (event === "PASSWORD_RECOVERY") cb();
      });
    },

    async join(code, name) {
      return ok(await sb.rpc("join_trip", { trip_code: code, display_name: name })) === true;
    },

    async load<T extends TableName>(table: T): Promise<Tables[T]> {
      let q = sb.from(table).select("*");
      const o = ORDER[table];
      if (o) {
        q = q.order(o[0], { ascending: o[1] });
        if (o[2]) q = q.limit(o[2]);
      }
      const rows = (ok(await q) ?? []) as unknown[];
      return (table === "info" ? (rows[0] ?? {}) : rows) as Tables[T];
    },

    async insert(table, row) {
      ok(await sb.from(table).insert(row));
    },

    async update(table, match, patch) {
      let q = sb.from(table).update(patch);
      for (const [k, v] of Object.entries(match)) q = q.eq(k, v as string);
      ok(await q);
    },

    async remove(table, match) {
      let q = sb.from(table).delete();
      for (const [k, v] of Object.entries(match)) q = q.eq(k, v as string);
      ok(await q);
    },

    async saveInfo(info: Info) {
      ok(await sb.from("info").upsert({ id: 1, ...info, updated_at: new Date().toISOString() } as Row));
    },

    subscribe(cb) {
      sb.channel("trip")
        .on("postgres_changes", { event: "*", schema: "public" }, (p) => cb(p.table as TableName))
        .subscribe((status) => {
          if (status === "SUBSCRIBED") cb("*");
        });
    },

    async upload(blob) {
      const path = `${myId}/${newId()}.jpg`;
      ok(await sb.storage.from("photos").upload(path, blob, { contentType: blob.type || "image/jpeg" }));
      return path;
    },

    async urls(paths) {
      const { data, error } = await sb.storage.from("photos").createSignedUrls(paths, 60 * 60 * 12);
      const map: Record<string, string> = {};
      if (!error && data) for (const d of data) if (d.signedUrl && d.path) map[d.path] = d.signedUrl;
      return map;
    },
  };
  return api;
}
