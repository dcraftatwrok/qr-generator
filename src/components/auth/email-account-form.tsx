"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { EmailAccountMode } from "@/application/email-account";
import { validOtp, validateEmail, validateNewPassword, type AuthError } from "@/domain/auth";
import { emailAccountClient } from "@/infrastructure/auth/email-client";
import { browserAuth } from "@/infrastructure/auth/client";
import { authMessages } from "@/i18n/auth-messages";
import { emailAccountMessages } from "@/i18n/email-account-messages";
import type { Locale } from "@/i18n/messages";
import { AuthEmailField, AuthPasswordField } from "./fields";

export function EmailAccountForm({ mode, locale, configured, error, onError, onComplete, loginHref, pending, setPending }: {
  mode: EmailAccountMode; locale: Locale; configured: boolean; error: AuthError | null;
  onError(error: AuthError | null): void; onComplete(): void; loginHref: string;
  pending: boolean; setPending(value: boolean): void;
}) {
  const [step, setStep] = useState<"email" | "code" | "password" | "saved">("email");
  const [email, setEmail] = useState(""), [otp, setOtp] = useState("");
  const [password, setPassword] = useState(""), [confirmation, setConfirmation] = useState("");
  const [resendAt, setResendAt] = useState(0), [now, setNow] = useState(0);
  const focus = useRef<HTMLDivElement>(null), inFlight = useRef(false);
  const t = authMessages[locale], m = emailAccountMessages[locale];
  const seconds = Math.max(0, Math.ceil((resendAt - now) / 1000));
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  useEffect(() => { if (step !== "email") focus.current?.querySelector<HTMLInputElement>("input")?.focus(); }, [step]);
  const start = () => { if (pending || inFlight.current || !configured) return false; inFlight.current = true; setPending(true); onError(null); return true; };
  const stop = () => { inFlight.current = false; setPending(false); };
  async function send() {
    const invalid = validateEmail(email); if (invalid) { onError(invalid); return; }
    if (!start()) return;
    try {
      const result = await emailAccountClient.requestCode(mode, email);
      if (result.error) { onError(result.error); return; }
      setEmail(email.trim().toLowerCase()); setOtp(""); setPassword(""); setConfirmation("");
      const time = Date.now(); setNow(time); setResendAt(time + 60_000); setStep("code");
    } finally { stop(); }
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (step === "email") return send();
    if (step === "saved") return;
    if (!validOtp(otp)) { onError("otpInvalid"); return; }
    if (step === "password") {
      const invalid = validateNewPassword(password) || (password !== confirmation ? "passwordMismatch" : null);
      if (invalid) { onError(invalid); return; }
    }
    if (!start()) return;
    try {
      if (step === "code") {
        const result = await emailAccountClient.checkCode(email, otp);
        if (result.error) onError(result.error); else setStep("password");
      } else {
        const result = await emailAccountClient.setPassword(email, otp, password);
        if (result.error) { onError(result.error); if (["otpInvalid", "otpExpired"].includes(result.error)) { setStep("code"); setOtp(""); setPassword(""); setConfirmation(""); } return; }
        // Reset already committed. A login failure must not resubmit a consumed OTP.
        const login = await browserAuth.signIn(email, password);
        setPassword(""); setConfirmation(""); setOtp("");
        if (login.error) { setStep("saved"); onError(null); } else onComplete();
      }
    } finally { stop(); }
  }
  return <form onSubmit={submit} method="post" noValidate aria-busy={pending}>
    <div ref={focus}>
      {step === "email" ? <><AuthEmailField value={email} onChange={value => { setEmail(value); onError(null); }} disabled={pending} invalid={error === "email"} locale={locale}/>{mode === "register" && <p className="auth-flow-help">{m.existing}</p>}</>
        : step === "saved" ? <p role="status" className="auth-flow-help">{m.success}</p>
        : <><p className="auth-flow-email">{email}</p>{step === "code" ? <><p role="status" className="auth-flow-help">{m.instructions}</p><div className="auth-field"><label htmlFor="otp">{m.code}</label><div className="auth-input"><input id="otp" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={otp} onChange={e => { setOtp(e.target.value.replace(/[^0-9]/g, "")); onError(null); }} disabled={pending} required aria-invalid={error === "otpInvalid" || error === "otpExpired"} aria-describedby={error ? "auth-error" : undefined}/></div></div></>
          : <><AuthPasswordField value={password} onChange={value => { setPassword(value); onError(null); }} disabled={pending} invalid={error === "passwordRequired" || error === "passwordLength"} locale={locale} newPassword/><AuthPasswordField id="confirm-password" label={m.confirm} value={confirmation} onChange={value => { setConfirmation(value); onError(null); }} disabled={pending} invalid={error === "passwordMismatch"} locale={locale} newPassword/></>}</>}
    </div>
    {error && <p id="auth-error" role="alert" className="auth-error">{t.errors[error]}</p>}
    {step === "saved" ? <Link className="auth-submit" href={loginHref}>{t.login}</Link> : <button type="submit" className="auth-submit" disabled={pending || !configured}>{pending ? t.pending : step === "email" ? m.send : step === "code" ? m.verify : m.setPassword}<ArrowRight size={17}/></button>}
    {(step === "code" || step === "password") && <div className="auth-flow-actions"><button type="button" onClick={send} disabled={pending || seconds > 0}>{seconds > 0 ? m.wait(seconds) : m.resend}</button><button type="button" disabled={pending} onClick={() => { setStep("email"); setOtp(""); setPassword(""); setConfirmation(""); onError(null); }}>{m.changeEmail}</button></div>}
  </form>;
}
