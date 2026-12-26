import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/reset-password-form";
export const metadata: Metadata = { title: "Choose a new password", robots: { index: false, follow: false } };
export default function ResetPasswordPage() { return <section className="section-block auth-page"><div className="auth-intro"><span className="eyebrow">ACCOUNT RECOVERY</span><h1>Set a new<br /><em>password.</em></h1><p>Choose a new password for your ZERCO account.</p></div><div className="auth-card"><span className="eyebrow">SECURE UPDATE</span><ResetPasswordForm /></div></section>; }
