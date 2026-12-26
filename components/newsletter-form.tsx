"use client";

import { useState } from "react";

export function NewsletterForm({ enabled = false }: { enabled?: boolean }) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ email, consent })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Subscription could not be saved.");
      setMessage("Your subscription preference has been recorded. Email dispatch is not connected in this build.");
      setEmail("");
      setConsent(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Subscription could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return <form className="newsletter-form" onSubmit={submit}>
    <label htmlFor="newsletter-email">EMAIL ADDRESS</label>
    <div>
      <input id="newsletter-email" type="email" name="email" placeholder="you@example.com" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
      <button type="submit" aria-label="Subscribe to newsletter" disabled={busy || !consent || !enabled}>{busy ? "…" : "↗"}</button>
    </div>
    <label className="newsletter-consent"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} required /> I agree to receive email updates from ZERCO.</label>
    <small>{enabled ? "Email updates are subject to the published privacy and unsubscribe policy." : "Newsletter sign-up will open when the store privacy and unsubscribe workflow is configured."}</small>
    {message && <p className="newsletter-feedback" role="status">{message}</p>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </form>;
}
