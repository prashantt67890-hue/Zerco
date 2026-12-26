"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createBrowserClient } from "@supabase/ssr";

function browserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? createBrowserClient(url, key) : null;
}

export function AuthForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(""); const [error, setError] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const supabase = browserClient();
    if (!supabase) { setBusy(false); setError("Customer accounts are not enabled yet. Connect Supabase using the setup guide."); return; }
    const result = mode === "login"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { data: { full_name: name } } });
    setBusy(false);
    if (result.error) { setError(result.error.message); return; }
    if (mode === "signup" && !result.data.session) { setMessage("Check your email to confirm your account, then sign in."); return; }
    router.push("/"); router.refresh();
  }
  return <div className="auth-card"><span className="eyebrow">ZERCO / YOUR ACCOUNT</span><div className="auth-tabs"><button className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setError(""); setMessage(""); }}>SIGN IN</button><button className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); setError(""); setMessage(""); }}>CREATE ACCOUNT</button></div><form onSubmit={submit}>{mode === "signup" && <label>FULL NAME<input required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></label>}<label>EMAIL ADDRESS<input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label><label>PASSWORD<input required type="password" minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} /></label><button className="button button-dark button-block" disabled={busy}>{busy ? "PLEASE WAIT…" : mode === "login" ? "SIGN IN ↗" : "CREATE ACCOUNT ↗"}</button></form>{error && <p className="form-error" role="alert">{error}</p>}{message && <p className="inline-notice" role="status">{message}</p>}<div className="auth-extra"><Link href="/forgot-password">Forgot password?</Link></div><p className="auth-footnote">Passwords are handled by Supabase Auth; ZERCO does not store raw passwords.</p></div>;
}
