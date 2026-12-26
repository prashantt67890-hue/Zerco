"use client";
import { useState } from "react";
import { createBrowserClient } from "@supabase/ssr";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState(""); const [message, setMessage] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL; const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) { setBusy(false); setError("Password reset is not enabled until Supabase is connected."); return; }
    const origin = process.env.NEXT_PUBLIC_SITE_URL || window.location.origin;
    const { error } = await createBrowserClient(url, key).auth.resetPasswordForEmail(email, { redirectTo: `${origin}/reset-password` });
    setBusy(false); if (error) setError(error.message); else setMessage("If the address is registered, a password-reset email will arrive shortly.");
  }
  return <form className="simple-auth-form" onSubmit={submit}><label>EMAIL ADDRESS<input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label><button className="button button-dark button-block" disabled={busy}>{busy ? "SENDING…" : "SEND RESET LINK ↗"}</button>{error && <p className="form-error" role="alert">{error}</p>}{message && <p className="inline-notice" role="status">{message}</p>}</form>;
}
