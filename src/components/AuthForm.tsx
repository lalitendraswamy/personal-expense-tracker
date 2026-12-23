"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "../lib/client";
import { Icon } from "./Icon";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const signup = mode === "signup";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await api(`/api/auth/${mode}`, {
        method: "POST",
        body: { email: form.get("email"), password: form.get("password") }
      });
      window.location.assign("/");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  }

  return <main className="auth-page"><div className="auth-card">
    <div className="brand"><span className="brand-mark"><Icon name="wallet" size={24}/></span><span>Paisa<span className="brand-dot">.</span></span></div>
    <h1>{signup ? "Create your account" : "Sign in to Paisa"}</h1>
    <p>{signup ? "Start tracking your income and expenses." : "Your money at a glance."}</p>
    <form method="post" onSubmit={submit}>
      <label>Email<input name="email" type="email" autoComplete="email" required maxLength={254}/></label>
      <label>Password<input name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} required minLength={8} maxLength={128}/></label>
      {error && <p className="notice" role="alert">{error}</p>}
      <button className="primary" type="submit" disabled={busy}>{signup ? "Create account" : "Log in"}</button>
    </form>
    <p>{signup ? "Already have an account? " : "New to Paisa? "}
      <Link className="text-link" href={signup ? "/login" : "/signup"}>{signup ? "Log in" : "Create an account"}</Link></p>
  </div></main>;
}
