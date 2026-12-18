import { useRef, useState, type FormEvent } from "react";
import { useTrip } from "../state/TripContext";
import { Avatar } from "../components/Avatar";
import { RichText } from "../components/RichText";
import { LinkInserter } from "../components/LinkInserter";
import { ago, cx, fmtLong, isoDay, newId, parseDay, shrinkImage, today, ts } from "../lib/utils";
import { Poll } from "./Poll";
import type { Post } from "../types";
import ui from "../styles/ui.module.css";
import s from "./Feed.module.css";

function Composer() {
  const { api, me, act, toast } = useTrip();
  const [kind, setKind] = useState<Post["kind"]>("update");
  const [body, setBody] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [fileKey, setFileKey] = useState(0);
  const [options, setOptions] = useState(["", ""]);
  const [multi, setMulti] = useState(false);
  const isPoll = kind === "poll";
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  function pick(file: File | null) {
    setPhoto(file);
    setPreview(file ? URL.createObjectURL(file) : null);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const text = body.trim();
    const choices = options.map((o) => o.trim()).filter(Boolean);
    if (isPoll) {
      if (!text) return toast("Write the poll question first");
      if (choices.length < 2) return toast("Add at least two options");
    } else if (!text && !photo) return;
    setBusy(true);
    const ok = await act(async () => {
      if (isPoll) {
        const id = newId();
        await api.insert("posts", { id, kind, body: text, image_path: null, multi });
        for (const label of choices) await api.insert("poll_options", { post_id: id, label });
        return;
      }
      const image_path = photo ? await api.upload(await shrinkImage(photo)) : null;
      await api.insert("posts", { kind, body: text, image_path });
    }, isPoll ? "Poll posted" : undefined);
    if (ok) {
      setBody("");
      pick(null);
      setFileKey((k) => k + 1);
      setOptions(["", ""]);
      setMulti(false);
    }
    setBusy(false);
  }

  return (
    <form className={cx(ui.card, s.compose)} onSubmit={submit}>
      <div className={s.composeTop}>
        {me && <Avatar uid={me} />}
        <textarea
          ref={bodyRef}
          rows={2}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={
            isPoll ? "Ask the group, e.g. What do we eat on Saturday?" : kind === "question" ? "What do you want to ask the group?" : "Share an update or a photo…"
          }
          aria-label={isPoll ? "Poll question" : "Post text"}
        />
      </div>
      {!isPoll && (
        <div className={s.linkRow}>
          <LinkInserter target={bodyRef} value={body} onChange={setBody} />
        </div>
      )}
      {isPoll && (
        <div className={s.pollSetup}>
          {options.map((o, i) => (
            <div key={i} className={s.optionRow}>
              <input
                value={o}
                onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))}
                placeholder={`Option ${i + 1}`}
                aria-label={`Option ${i + 1}`}
                maxLength={120}
              />
              {options.length > 2 && (
                <button type="button" className={ui.link} onClick={() => setOptions(options.filter((_, j) => j !== i))} aria-label={`Remove option ${i + 1}`}>
                  ×
                </button>
              )}
            </div>
          ))}
          <div className={ui.row}>
            <button type="button" className={ui.link} onClick={() => setOptions([...options, ""])}>
              + Add option
            </button>
            <label className={s.multi}>
              <input type="checkbox" checked={multi} onChange={(e) => setMulti(e.target.checked)} />
              People can pick more than one
            </label>
          </div>
        </div>
      )}
      {preview && !isPoll && <img className={s.preview} src={preview} alt="Selected photo" />}
      <div className={s.bar}>
        <div className={ui.seg} role="group" aria-label="Post type">
          <button type="button" className={cx(kind === "update" && ui.segOn)} onClick={() => setKind("update")}>
            Update
          </button>
          <button type="button" className={cx(kind === "question" && ui.segOn)} onClick={() => setKind("question")}>
            Question
          </button>
          <button type="button" className={cx(isPoll && ui.segOn)} onClick={() => setKind("poll")}>
            Poll
          </button>
        </div>
        {!isPoll && (
          <label className={cx(ui.btn, ui.ghost, s.file)}>
            Photo
            <input key={fileKey} type="file" accept="image/*" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
          </label>
        )}
        <button type="submit" className={cx(ui.btn, s.post)} disabled={busy}>
          {busy ? "Posting…" : "Post"}
        </button>
      </div>
    </form>
  );
}

function PostCard({ post }: { post: Post }) {
  const { api, me, data, nameOf, photoUrls, act } = useTrip();
  const [comment, setComment] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const likes = data.likes.filter((l) => l.post_id === post.id);
  const liked = likes.some((l) => l.author === me);
  const comments = data.comments.filter((c) => c.post_id === post.id).sort((a, b) => ts(a.created_at) - ts(b.created_at));
  const question = post.kind === "question";
  const poll = post.kind === "poll";
  const img = post.image_path ? photoUrls[post.image_path] : null;

  const toggleLike = () =>
    act(() => (liked ? api.remove("likes", { post_id: post.id, author: me }) : api.insert("likes", { post_id: post.id })));

  async function sendComment(e: FormEvent) {
    e.preventDefault();
    const text = comment.trim();
    if (!text) return;
    setComment("");
    if (!(await act(() => api.insert("comments", { post_id: post.id, body: text })))) setComment(text);
  }

  return (
    <article className={cx(ui.card, question && s.q, poll && s.pollCard)}>
      <div className={s.head}>
        <Avatar uid={post.author} />
        <div>
          <div className={s.who}>
            {nameOf(post.author)}
            {question && <span className={s.tag}>Question</span>}
            {poll && <span className={cx(s.tag, s.pollTag)}>Poll</span>}
          </div>
          <div className={ui.muted}>{ago(ts(post.created_at))}</div>
        </div>
      </div>
      {post.body && (
        <div className={cx(s.body, poll && s.pollQ)}>
          <RichText text={post.body} />
        </div>
      )}
      {poll && <Poll post={post} />}
      {img && <img className={s.photo} src={img} alt={`Photo from ${nameOf(post.author)}`} loading="lazy" />}
      <div className={s.acts}>
        <button className={cx(ui.link, liked && s.liked)} onClick={toggleLike} aria-pressed={liked}>
          {liked ? "♥" : "♡"} {likes.length || ""} Like
        </button>
        <button className={ui.link} onClick={(e) => (e.currentTarget.closest("article")?.querySelector("form input") as HTMLInputElement | null)?.focus()}>
          {comments.length ? comments.length + " " : ""}
          {question ? "Answer" : "Comment"}
        </button>
        {post.author === me && (
          <button
            className={cx(ui.link, s.del)}
            onClick={() => (confirmDelete ? act(() => api.remove("posts", { id: post.id }), "Post deleted") : setConfirmDelete(true))}
          >
            {confirmDelete ? "Tap again to delete" : "Delete"}
          </button>
        )}
      </div>
      {comments.length > 0 && (
        <div className={s.comments}>
          {comments.map((c) => (
            <div key={c.id} className={s.comment}>
              <Avatar uid={c.author} small />
              <div className={s.bubble}>
                <b>{nameOf(c.author)}</b>
                <RichText text={c.body} />
              </div>
              {c.author === me && (
                <button className={ui.link} onClick={() => act(() => api.remove("comments", { id: c.id }))} aria-label="Delete comment">
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      <form className={s.commentForm} onSubmit={sendComment}>
        <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder={question ? "Write an answer…" : "Write a comment…"} aria-label="Comment" />
        <button className={ui.btn} type="submit">
          Send
        </button>
      </form>
    </article>
  );
}

function Sidebar() {
  const { data } = useTrip();
  const t = isoDay(today());
  const next = [...data.plan].sort((a, b) => (a.day + (a.time || "99")).localeCompare(b.day + (b.time || "99"))).find((p) => p.day >= t);
  const going = data.members.filter((m) => m.status === "going");
  const maybe = data.members.filter((m) => m.status === "maybe").length;
  const open = data.bring.filter((b) => !b.who);
  const nextDay = next ? parseDay(next.day) : null;

  return (
    <aside className={s.side}>
      <div className={ui.card}>
        <h3>Next up</h3>
        {next ? (
          <>
            <div className={s.nextTitle}>{next.title}</div>
            <div className={ui.muted}>
              {nextDay ? fmtLong(nextDay) : next.day}
              {next.time ? " · " + next.time : ""}
            </div>
            <p className={s.sideLink}>
              <a href="#plan">See the plan</a>
            </p>
          </>
        ) : (
          <p className={ui.muted}>
            Nothing planned yet. <a href="#plan">Add something</a>
          </p>
        )}
      </div>
      <div className={ui.card}>
        <h3>Who's coming</h3>
        {going.length ? (
          <>
            <div className={s.stack}>
              {going.map((m) => (
                <Avatar key={m.uid} uid={m.uid} />
              ))}
            </div>
            <p className={cx(ui.muted, s.sideLink)}>
              {going.length} in · {maybe} maybe · <a href="#crew">RSVP</a>
            </p>
          </>
        ) : (
          <p className={ui.muted}>
            No one has answered yet. <a href="#crew">RSVP</a>
          </p>
        )}
      </div>
      <div className={ui.card}>
        <h3>Still needed</h3>
        {open.length ? (
          <>
            {open.slice(0, 4).map((b) => (
              <div key={b.id} className={s.sideRow}>
                ○ {b.item}
              </div>
            ))}
            <p className={s.sideLink}>
              <a href="#bring">Claim something</a>
            </p>
          </>
        ) : (
          <p className={ui.muted}>Everything is covered 🎉</p>
        )}
      </div>
    </aside>
  );
}

export function Feed() {
  const { data } = useTrip();
  const posts = [...data.posts].sort((a, b) => ts(b.created_at) - ts(a.created_at));
  return (
    <div className={s.grid}>
      <div>
        <Composer />
        <div className={s.posts}>
          {posts.length ? (
            posts.map((p) => <PostCard key={p.id} post={p} />)
          ) : (
            <div className={cx(ui.card, ui.empty)}>No posts yet. Kick things off with the first update.</div>
          )}
        </div>
      </div>
      <Sidebar />
    </div>
  );
}
