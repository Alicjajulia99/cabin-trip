import type { Api, Row, TableName, Tables } from "../types";
import { addDays, isoDay, newId, today } from "./utils";

const KEY = "cabin-trip-demo-v3";
type DemoData = Omit<Tables, "info"> & { info: Tables["info"] | null };

/** Local-only backend with sample data, used when no Supabase details are set. */
export function demoApi(): Api {
  let data: DemoData | null = null;
  try {
    data = JSON.parse(localStorage.getItem(KEY) || "null");
  } catch {
    /* ignore */
  }
  const D: DemoData = data ?? seed();
  let listener: (t: TableName | "*") => void = () => {};
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(D));
    } catch {
      /* storage full or blocked */
    }
  };
  const emit = (t: TableName) => {
    save();
    setTimeout(() => listener(t), 0);
  };
  const matches = (r: Row, m: Row) => Object.entries(m).every(([k, v]) => r[k] === v);
  const list = (t: TableName) => D[t] as unknown as Row[];

  return {
    demo: true,
    async init() {
      return { uid: "me", member: D.members.some((m) => m.uid === "me") };
    },
    async isMember() {
      return D.members.some((m) => m.uid === "me");
    },
    async signUp() {
      return "me";
    },
    async logIn() {
      return "me";
    },
    async logOut() {
      try {
        localStorage.removeItem(KEY);
      } catch {
        /* ignore */
      }
    },
    async forgot() {},
    async setPassword() {},
    onRecovery() {},
    async join(_code, name) {
      D.members.push({ uid: "me", name, status: null, joined_at: new Date().toISOString() });
      emit("members");
      return true;
    },
    async load<T extends TableName>(t: T): Promise<Tables[T]> {
      const v = t === "info" ? (D.info ?? {}) : D[t];
      return JSON.parse(JSON.stringify(v)) as Tables[T];
    },
    async insert(t, row) {
      list(t).push({ id: newId(), author: "me", created_at: new Date().toISOString(), ...row });
      emit(t);
    },
    async update(t, m, patch) {
      for (const r of list(t)) if (matches(r, m)) Object.assign(r, patch);
      emit(t);
    },
    async remove(t, m) {
      const keep = list(t).filter((r) => !matches(r, m));
      (D as unknown as Record<string, Row[]>)[t] = keep;
      emit(t);
    },
    async saveInfo(info) {
      D.info = { ...info };
      emit("info");
    },
    subscribe(cb) {
      listener = cb;
    },
    async upload(blob) {
      return await new Promise<string>((res) => {
        const fr = new FileReader();
        fr.onload = () => res(String(fr.result));
        fr.readAsDataURL(blob);
      });
    },
    async urls(paths) {
      return Object.fromEntries(paths.map((p) => [p, p]));
    },
  };
}

function seed(): DemoData {
  const start = addDays(today(), 35);
  const d = (n: number) => isoDay(addDays(start, n));
  const ago = (h: number) => new Date(Date.now() - h * 3600e3).toISOString();
  const people = ["Ingrid", "Magnus", "Sofie", "Jonas", "Emma", "Henrik", "Nora", "Elias", "Thea", "Sander", "Maja", "Lars"];
  const st = ["going", "going", "going", "maybe", "going", "going", "going", "maybe", "going", "no", "going", null] as const;
  return {
    members: people.map((name, i) => ({ uid: "p" + i, name, status: st[i], joined_at: ago(200 - i) })),
    info: {
      name: "Hyttetur 2027",
      start_date: d(0),
      end_date: d(3),
      place: "Hemsedal",
      address: "Fjellvegen 12, 3560 Hemsedal",
      map_url: "",
      checkin: "Friday from 16:00",
      checkout: "Monday by 12:00",
      cost: "1 450 kr per person",
      pay_to: "Vipps to Ingrid",
      notes:
        "Last 2 km is a gravel road – winter tyres or chains.\nParking for 4 cars, so please carpool.\nWood stove + sauna. Firewood in the shed, but bring extra.\nWi‑Fi: Hytta2027 / password on the fridge.",
    },
    posts: [
      { id: "a1", author: "p0", kind: "update", body: "Cabin is booked! 🎉 Four nights in Hemsedal. Pay your share by the end of the month and put your name next to something on the Bring list.", image_path: null, created_at: ago(30) },
      { id: "a2", author: "p3", kind: "question", body: "Who's driving from Oslo on Friday? I have room for 3 + skis.", image_path: null, created_at: ago(9) },
      { id: "a3", author: "p4", kind: "update", body: "Made a playlist for the drive up. Add your songs, no ABBA vetoes allowed.", image_path: null, created_at: ago(2) },
      { id: "a4", author: "p2", kind: "poll", body: "What do we eat on Saturday night?", image_path: null, created_at: ago(1), multi: false, closed: false, winner: null },
    ],
    poll_options: [
      { id: "o1", post_id: "a4", label: "Tacos", author: "p2", created_at: ago(1) },
      { id: "o2", post_id: "a4", label: "Homemade pizza", author: "p2", created_at: ago(1) },
      { id: "o3", post_id: "a4", label: "Reindeer stew", author: "p5", created_at: ago(0.8) },
    ],
    poll_votes: [
      { option_id: "o1", post_id: "a4", author: "p0" },
      { option_id: "o1", post_id: "a4", author: "p1" },
      { option_id: "o1", post_id: "a4", author: "p6" },
      { option_id: "o2", post_id: "a4", author: "p3" },
      { option_id: "o2", post_id: "a4", author: "p4" },
      { option_id: "o3", post_id: "a4", author: "p5" },
    ],
    option_items: [
      { id: "i1", option_id: "o1", post_id: "a4", item: "Tortillas (3 packs)", author: "p2", created_at: ago(1) },
      { id: "i2", option_id: "o1", post_id: "a4", item: "Minced meat 2 kg", author: "p2", created_at: ago(1) },
      { id: "i3", option_id: "o1", post_id: "a4", item: "Salsa, cheese, sour cream", author: "p6", created_at: ago(0.9) },
      { id: "i4", option_id: "o2", post_id: "a4", item: "Pizza flour + yeast", author: "p4", created_at: ago(0.9) },
      { id: "i5", option_id: "o3", post_id: "a4", item: "Finnbiff 2 kg", author: "p5", created_at: ago(0.8) },
      { id: "i6", option_id: "o3", post_id: "a4", item: "Lingonberry jam", author: "p5", created_at: ago(0.8) },
    ],
    comments: [
      { id: "c1", post_id: "a2", author: "p6", body: "Me and Elias! Leaving around 15?", created_at: ago(8) },
      { id: "c2", post_id: "a2", author: "p3", body: "Perfect, 15:00 from Majorstuen.", created_at: ago(7) },
      { id: "c3", post_id: "a1", author: "p1", body: "Legend. Paid ✔", created_at: ago(20) },
    ],
    likes: [
      { post_id: "a1", author: "p1" },
      { post_id: "a1", author: "p2" },
      { post_id: "a1", author: "p4" },
      { post_id: "a1", author: "p8" },
      { post_id: "a3", author: "p0" },
    ],
    messages: [
      { id: "m1", author: "p1", body: "Is there a hot tub??", created_at: ago(5) },
      { id: "m2", author: "p0", body: "No hot tub, but sauna + snow = same thing", created_at: ago(4.9) },
      { id: "m3", author: "p5", body: "I'm bringing the projector for movie night", created_at: ago(1.2) },
      { id: "m4", author: "p2", body: "Taco Friday is non-negotiable", created_at: ago(0.4) },
    ],
    plan: [
      { id: "l1", day: d(0), time: "18:00", title: "Arrive + taco night", note: "First car lights the stove", author: "p0", created_at: ago(20) },
      { id: "l2", day: d(1), time: "10:00", title: "Ski day in Hemsedal", note: "Lift passes on your own", author: "p1", created_at: ago(19) },
      { id: "l3", day: d(1), time: "19:30", title: "Sauna and snow roll", note: null, author: "p2", created_at: ago(18) },
      { id: "l4", day: d(2), time: "20:00", title: "Quiz night", note: "Teams of three, Henrik hosts", author: "p5", created_at: ago(10) },
    ],
    bring: [
      { id: "b1", item: "Extra firewood", who: "p1", done: false, author: "p0", created_at: ago(20) },
      { id: "b2", item: "Coffee + kokekaffe pot", who: "p6", done: true, author: "p0", created_at: ago(20) },
      { id: "b3", item: "Bluetooth speaker", who: "p4", done: false, author: "p0", created_at: ago(20) },
      { id: "b4", item: "Board games", who: null, done: false, author: "p2", created_at: ago(12) },
      { id: "b5", item: "Taco ingredients for 13", who: null, done: false, author: "p2", created_at: ago(12) },
      { id: "b6", item: "Projector + HDMI", who: "p5", done: false, author: "p5", created_at: ago(1) },
    ],
  };
}
