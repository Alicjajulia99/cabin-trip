export type Rsvp = "going" | "maybe" | "no";

export interface Member {
  uid: string;
  name: string;
  status: Rsvp | null;
  joined_at: string;
}

export interface Info {
  name?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  place?: string | null;
  address?: string | null;
  map_url?: string | null;
  checkin?: string | null;
  checkout?: string | null;
  cost?: string | null;
  pay_to?: string | null;
  notes?: string | null;
}

export interface Post {
  id: string;
  author: string;
  kind: "update" | "question" | "poll";
  body: string | null;
  image_path: string | null;
  created_at: string;
  /** Polls only: can people pick more than one option? */
  multi?: boolean;
  /** Polls only: closed by the person who made it */
  closed?: boolean;
  /** Polls only: the option that was picked */
  winner?: string | null;
}

export interface PollOption {
  id: string;
  post_id: string;
  label: string;
  author: string;
  created_at: string;
}

export interface PollVote {
  option_id: string;
  post_id: string;
  author: string;
}

/** Something to buy for a poll option (e.g. tortillas for "Tacos"). */
export interface OptionItem {
  id: string;
  option_id: string;
  post_id: string;
  item: string;
  author: string;
  created_at: string;
}

export interface Comment {
  id: string;
  post_id: string;
  author: string;
  body: string;
  created_at: string;
}

export interface Like {
  post_id: string;
  author: string;
}

export interface Message {
  id: string;
  author: string;
  body: string;
  created_at: string;
}

export interface PlanItem {
  id: string;
  day: string;
  time: string | null;
  title: string;
  note: string | null;
  author: string;
  created_at: string;
}

export interface BringItem {
  id: string;
  item: string;
  who: string | null;
  done: boolean;
  author: string;
  created_at: string;
}

export interface Tables {
  members: Member[];
  info: Info;
  posts: Post[];
  comments: Comment[];
  likes: Like[];
  messages: Message[];
  plan: PlanItem[];
  bring: BringItem[];
  poll_options: PollOption[];
  poll_votes: PollVote[];
  option_items: OptionItem[];
}

export type TableName = keyof Tables;
export const TABLES: TableName[] = ["members", "info", "posts", "comments", "likes", "messages", "plan", "bring", "poll_options", "poll_votes", "option_items"];

export type Row = Record<string, unknown>;

/** Everything the app needs from a backend. Implemented by Supabase and by the local demo. */
export interface Api {
  demo: boolean;
  init(): Promise<{ uid: string | null; member: boolean }>;
  isMember(): Promise<boolean>;
  signUp(email: string, password: string): Promise<string>;
  logIn(email: string, password: string): Promise<string>;
  logOut(): Promise<void>;
  forgot(email: string): Promise<void>;
  setPassword(password: string): Promise<void>;
  onRecovery(cb: () => void): void;
  join(code: string, name: string): Promise<boolean>;
  load<T extends TableName>(table: T): Promise<Tables[T]>;
  insert(table: TableName, row: Row): Promise<void>;
  update(table: TableName, match: Row, patch: Row): Promise<void>;
  remove(table: TableName, match: Row): Promise<void>;
  saveInfo(info: Info): Promise<void>;
  subscribe(cb: (table: TableName | "*") => void): void;
  upload(blob: Blob): Promise<string>;
  urls(paths: string[]): Promise<Record<string, string>>;
}
