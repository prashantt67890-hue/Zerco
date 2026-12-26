"use client";
import { useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";

export function ResetPasswordForm() {
  const router = useRouter(); const [password, setPassword] = useState(""); const [confirm, setConfirm] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError(""); if (password !== confirm) { setError("The passwords do not match."); return; }
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL; const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) { setError("Password updates are not enabled until Supabase is connected."); return; }
    setBusy(true); const { error } = await createBrowserClient(url, key).auth.updateUser({ password }); setBusy(false);
    if (error) setError(error.message); else { router.push("/account"); router.refresh(); }
  }
  return <form className="simple-auth-form" onSubmit={submit}><label>NEW PASSWORD<input required type="password" minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} /></label><label>CONFIRM PASSWORD<input required type="password" minLength={8} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} /></label><button className="button button-dark button-block" disabled={busy}>{busy ? "UPDATING…" : "UPDATE PASSWORD ↗"}</button>{error && <p className="form-error" role="alert">{error}</p>}</form>;
}
