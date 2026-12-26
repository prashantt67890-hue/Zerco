"use client";
import { createBrowserClient } from "@supabase/ssr";
import { useRouter } from "next/navigation";

export function SignOutButton() {
  const router = useRouter();
  async function signOut() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL; const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url && key) { await createBrowserClient(url, key).auth.signOut(); router.push("/"); router.refresh(); }
  }
  return <button className="text-link" onClick={signOut}>SIGN OUT ↗</button>;
}
