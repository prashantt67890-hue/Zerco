import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/components/forgot-password-form";
export const metadata: Metadata = { title: "Reset password", robots: { index: false, follow: false } };
export default function ForgotPasswordPage() { return <section className="section-block auth-page"><div className="auth-intro"><span className="eyebrow">ACCOUNT RECOVERY</span><h1>Find your<br /><em>way back.</em></h1><p>Enter the email address associated with your ZERCO account.</p><Link href="/login" className="text-arrow">BACK TO SIGN IN ↗</Link></div><div className="auth-card"><span className="eyebrow">PASSWORD RESET</span><h2>Reset access.</h2><ForgotPasswordForm /></div></section>; }
