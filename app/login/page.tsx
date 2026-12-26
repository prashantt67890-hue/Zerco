import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";
export const metadata: Metadata = { title: "Account" };
export default function LoginPage() { return <section className="section-block auth-page"><div className="auth-intro"><span className="eyebrow">A PERSONAL SPACE</span><h1>Your ZERCO<br /><em>account.</em></h1><p>Keep your details, orders and saved pieces in one place.</p></div><AuthForm /></section>; }
