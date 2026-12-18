import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTrip, type AuthMode } from "../state/TripContext";
import { cx, errorMessage } from "../lib/utils";
import ui from "../styles/ui.module.css";
import s from "./AuthModal.module.css";

type Field = "name" | "email" | "pass" | "code";

const MODES: Record<AuthMode, { title: string; hint: string; show: Field[]; button: string; tabs?: boolean; forgot?: boolean; back?: boolean; switchUser?: boolean }> = {
  signup: { title: "Join the trip", hint: "Create your account. You'll need the secret word from the organiser.", show: ["name", "email", "pass", "code"], button: "Create account", tabs: true },
  login: { title: "Welcome back", hint: "Log in with the email and password you made before.", show: ["email", "pass"], button: "Log in", tabs: true, forgot: true },
  word: { title: "Almost there", hint: "Type your name and the secret word from the organiser.", show: ["name", "code"], button: "Join", switchUser: true },
  forgot: { title: "Reset password", hint: "We'll email you a link to choose a new password.", show: ["email"], button: "Send link", back: true },
  reset: { title: "New password", hint: "Choose a new password for your account.", show: ["pass"], button: "Save password" },
  rename: { title: "Change your name", hint: "This is how the others see you.", show: ["name"], button: "Save name" },
  demo: { title: "Join the trip", hint: "Demo mode: pick any name to try the site. Nothing leaves this browser.", show: ["name"], button: "Join" },
};

const WRONG_WORD = "That's not the right word. Check with the organiser and try again.";

export function AuthModal() {
  const { api, me, setMe, authMode: mode, openAuth, enter, nameOf, toast } = useTrip();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const firstInput = useRef<HTMLInputElement>(null);
  const pendingError = useRef<string | null>(null);

  // Reset the box whenever it switches to another step.
  useEffect(() => {
    if (!mode) return;
    setError(pendingError.current);
    pendingError.current = null;
    setHint(null);
    setPass("");
    setCode("");
    if (mode === "rename") setName(nameOf(me));
    const t = setTimeout(() => firstInput.current?.focus(), 50);
    return () => clearTimeout(t);
  }, [mode]);

  if (!mode) return null;
  const m = MODES[mode];
  const shows = (f: Field) => m.show.includes(f);
  const refFor = (f: Field) => (m.show[0] === f ? firstInput : undefined);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === "demo") {
        await api.join("", name.trim());
        setMe("me");
        enter();
      } else if (mode === "rename") {
        await api.update("members", { uid: me }, { name: name.trim() });
        openAuth(null);
      } else if (mode === "signup" || mode === "word") {
        if (mode === "signup") {
          if (pass.length < 6) throw new Error("Pick a password with at least 6 characters.");
          setMe(await api.signUp(email.trim(), pass));
        }
        if (await api.join(code.trim(), name.trim())) enter();
        else if (mode === "signup") {
          // show the error on the next step (signed up, but still needs the word)
          pendingError.current = WRONG_WORD;
          openAuth("word");
        } else setError(WRONG_WORD);
      } else if (mode === "login") {
        setMe(await api.logIn(email.trim(), pass));
        if (await api.isMember()) enter();
        else openAuth("word");
      } else if (mode === "forgot") {
        await api.forgot(email.trim());
        setHint("If that email has an account, a reset link is on its way. Check your inbox and spam folder.");
      } else if (mode === "reset") {
        if (pass.length < 6) throw new Error("Pick a password with at least 6 characters.");
        await api.setPassword(pass);
        toast("Password saved");
        if (await api.isMember()) enter();
        else openAuth("word");
      }
    } catch (err) {
      console.error(err);
      setError(errorMessage(err) || "Something went wrong. Try again.");
    }
    setBusy(false);
  }

  async function switchUser() {
    await api.logOut();
    location.reload();
  }

  return (
    <div className={s.backdrop} onClick={(e) => mode === "rename" && e.target === e.currentTarget && openAuth(null)}>
      <form className={cx(ui.card, s.box)} onSubmit={submit}>
        <div className={s.knit} aria-hidden="true" />
        {m.tabs && (
          <div className={ui.seg} role="group" aria-label="Account">
            <button type="button" className={cx(mode === "signup" && ui.segOn)} onClick={() => openAuth("signup")}>
              New here
            </button>
            <button type="button" className={cx(mode === "login" && ui.segOn)} onClick={() => openAuth("login")}>
              Log in
            </button>
          </div>
        )}
        <h2>{m.title}</h2>
        <p className={ui.muted}>{hint || m.hint}</p>

        {shows("name") && (
          <label>
            Your name
            <input ref={refFor("name")} value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="given-name" required />
          </label>
        )}
        {shows("email") && (
          <label>
            Email
            <input ref={refFor("email")} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" autoCapitalize="off" required />
          </label>
        )}
        {shows("pass") && (
          <label>
            Password
            <input
              ref={refFor("pass")}
              type="password"
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              required
            />
          </label>
        )}
        {shows("code") && (
          <label>
            Secret word
            <input value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false} required />
          </label>
        )}

        {error && <p className={s.err}>{error}</p>}
        <button className={ui.btn} type="submit" disabled={busy}>
          {busy ? "One moment…" : m.button}
        </button>

        {(m.forgot || m.back || m.switchUser) && (
          <div className={s.links}>
            {m.forgot && (
              <button type="button" className={ui.link} onClick={() => openAuth("forgot")}>
                Forgot password?
              </button>
            )}
            {m.back && (
              <button type="button" className={ui.link} onClick={() => openAuth("login")}>
                Back to log in
              </button>
            )}
            {m.switchUser && (
              <button type="button" className={ui.link} onClick={switchUser}>
                Use another account
              </button>
            )}
          </div>
        )}
      </form>
    </div>
  );
}
