"use client";

import { useEffect, useState } from "react";
import { GoogleButton } from "@/components/auth/GoogleButton";
import { AuthError, register, signInWithGoogle, signInWithPassword } from "@/lib/session";
import { mainHref, returnHref } from "@/lib/ai-host";

const MAKE = ["Make me a salon website…", "Make me a church website…", "Make me a savings app page…", "Make me a portfolio…"];

/**
 * Sign in or create an account without leaving Rezlify AI, so what the person typed is still here afterwards.
 * It is the same Rezlify account and the same checks as rezlify.com.
 */
export function SignIn(props: { mode: "signin" | "signup"; waiting: boolean; onMode: (m: "signin" | "signup") => void; onBack: () => void }) {
  const signup = props.mode === "signup";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [idea, setIdea] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setIdea((i) => (i + 1) % MAKE.length), 2600);
    return () => window.clearInterval(timer);
  }, []);

  const wrong = (e: unknown, fallback: string) => {
    setError(e instanceof AuthError ? e.message : fallback);
    setBusy(false);
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (signup && name.trim().length < 2) return setError("Enter your full name.");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Enter a valid email address.");
    if (password.length < 8) return setError("Your password needs at least 8 characters.");
    if (signup && !(/[a-z]/i.test(password) && /\d/.test(password))) return setError("Use letters and numbers in your password.");

    setBusy(true);
    try {
      if (signup) {
        await register({ name: name.trim(), email: email.trim(), password });
        // A new account confirms its email first (the code has been sent), then comes back here.
        window.history.replaceState(null, "", window.location.pathname);
        window.location.assign(returnHref("/verify-email"));
        return;
      }
      await signInWithPassword(email.trim(), password);
    } catch (err) {
      wrong(err, "Something went wrong. Please try again.");
    }
  }

  async function google(credential: string) {
    if (credential === "demo") return setError("Google sign-in isn't set up here yet.");
    setError("");
    setBusy(true);
    try {
      await signInWithGoogle(credential);
    } catch (err) {
      wrong(err, "Google sign-in failed. Please try again.");
    }
  }

  return (
    <section className="auth">
      <div className="formside">
        <form onSubmit={submit} noValidate>
          <button type="button" className="back" onClick={props.onBack}>
            &#8592; Back
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/rezai-mark.svg" alt="" width={46} height={46} />
          <h1>{signup ? (props.waiting ? "Save your website" : "Create your account") : "Welcome back"}</h1>

          <div className="google">
            <GoogleButton onSignedIn={(profile) => google(profile.credential)} />
          </div>
          <div className="or">or use email</div>

          {signup && (
            <label>
              Full name
              <input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
          )}
          <label>
            Email address
            <input type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label>
            Password
            <span className="pass">
              <input type={show ? "text" : "password"} autoComplete={signup ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" onClick={() => setShow(!show)}>
                {show ? "Hide" : "Show"}
              </button>
            </span>
          </label>
          {!signup && (
            <a className="forgot" href={mainHref("/forgot-password")}>
              Forgot password?
            </a>
          )}

          {error && (
            <p className="problem" role="alert">
              {error}
            </p>
          )}
          <button className="go" disabled={busy}>
            {busy ? "One moment…" : signup ? "Continue with email" : "Sign in"}
          </button>
          <p className="swap">
            {signup ? "Been here before?" : "First time here?"}{" "}
            <button
              type="button"
              onClick={() => {
                setError("");
                props.onMode(signup ? "signin" : "signup");
              }}
            >
              {signup ? "Sign in" : "Create an account"}
            </button>
          </p>
          <p className="legal">
            By continuing you accept Rezlify&apos;s <a href="https://rezlify.com/terms">Terms</a> and <a href="https://rezlify.com/privacy">Privacy Policy</a>.
          </p>
        </form>
      </div>
      <div className="artside" aria-hidden="true">
        <div className="hills" />
        <div className="asking">
          <span key={idea}>{MAKE[idea]}</span>
          <i>&#8593;</i>
        </div>
      </div>
    </section>
  );
}
