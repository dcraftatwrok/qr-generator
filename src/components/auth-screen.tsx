"use client";
import { useDocumentMetadata } from "./hooks/use-document-metadata";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { GoogleButton } from "./auth/google-button";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, QrCode } from "lucide-react";
import { AuthEmailField, AuthPasswordField } from "./auth/fields";
import { EmailAccountForm } from "./auth/email-account-form";
import { emailAccountMessages } from "@/i18n/email-account-messages";
import { AppHeader } from "./app-header";
import { browserAuth } from "@/infrastructure/auth/client";
import { authMessages } from "@/i18n/auth-messages";
import type { Locale } from "@/i18n/messages";
import { studioReturnPath } from "@/domain/qr-access";
import type { ContentKind } from "@/domain/qr-content";
import { accessMessages } from "@/i18n/access-messages";
import { contentMessages } from "@/i18n/content-messages";
import { validateCredentials, type AuthError, type AuthMode } from "@/domain/auth";

export function AuthScreen({ mode, initialLocale, configured, emailConfigured = configured, returnKind, initialError = null }: { mode: AuthMode; initialLocale: Locale; configured: boolean; emailConfigured?: boolean; returnKind?: ContentKind; initialError?: AuthError | null }) {
  const [locale, setLocale] = useState(initialLocale);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AuthError | null>(initialError);
  const router = useRouter();
  const t = authMessages[locale];
  const register = mode === "register";
  const destination = returnKind ? studioReturnPath(returnKind, locale) : `/account?lang=${locale}`;
  const back = returnKind ? `/?lang=${locale}&resume=1` : "/";
  useDocumentMetadata(locale, `${t[mode]} — QR Studio`);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !configured) return;
    const invalid = validateCredentials(mode, email, password);
    setError(invalid);
    if (invalid) return;
    setPending(true);
    const result = await browserAuth.signIn(email.trim(), password);
    if (result.error) { setError(result.error); setPending(false); return; }
    setPassword("");
    router.replace(destination); router.refresh();
  }
  async function google() {
    if (pending || !configured) return;
    setPending(true); setError(null);
    const result = await browserAuth.signInWithGoogle(`${window.location.origin}${destination}`, `${window.location.origin}/${mode}?lang=${locale}${returnKind ? `&type=${returnKind}` : ""}`);
    if (result.error) { setError(result.error); setPending(false); }
  }
  const emailError = error === "email";
  const passwordError = error === "passwordRequired" || error === "passwordLength";
  return <div className="auth-page">
    <AppHeader locale={locale} onLocale={setLocale} showAccount={false}/>
    <main className="auth-main">
      <Link href={back} className="auth-back"><ArrowLeft size={16}/>{t.back}</Link>
      <section className="auth-card" aria-labelledby="auth-heading">
        <div className="auth-mark" aria-hidden="true"><QrCode size={28}/></div>
        <h1 id="auth-heading">{t[mode]}</h1><p className="auth-subtitle">{returnKind ? accessMessages[locale].continue(contentMessages[locale].labels[returnKind]) : mode === "recover" ? emailAccountMessages[locale].recoverHelp : register ? t.join : t.welcome}</p>
        {mode !== "login" ? <EmailAccountForm key={mode} mode={mode} locale={locale} configured={emailConfigured} pending={pending} setPending={setPending} error={error} onError={setError} onComplete={() => { router.replace(destination); router.refresh(); }} loginHref={`/login?lang=${locale}${returnKind ? `&type=${returnKind}` : ""}`}/> : <form onSubmit={submit} method="post" noValidate aria-busy={pending}>
          <AuthEmailField value={email} onChange={value => { setEmail(value); setError(null); }} disabled={pending} invalid={emailError} locale={locale}/>
          <AuthPasswordField value={password} onChange={value => { setPassword(value); setError(null); }} disabled={pending} invalid={passwordError} locale={locale}/>
          {error && <p id="auth-error" role="alert" className="auth-error">{t.errors[error]}</p>}
          <button type="submit" className="auth-submit" disabled={pending || !configured}>{pending ? t.pending : t.login}<ArrowRight size={17}/></button>
          <Link className="auth-recover" href={`/forgot-password?lang=${locale}${returnKind ? `&type=${returnKind}` : ""}`}>{emailAccountMessages[locale].recover}</Link>
        </form>}
        <p className="auth-switch">{mode !== "login" ? t.hasAccount : t.noAccount} <Link href={`/${mode !== "login" ? "login" : "register"}?lang=${locale}${returnKind ? `&type=${returnKind}` : ""}`}>{mode !== "login" ? t.login : t.register}</Link></p>
        {mode !== "recover" && <><div className="auth-divider"><span>{t.or}</span></div>
        <GoogleButton onClick={google} disabled={pending || !configured} label={register ? t.googleRegister : t.googleLogin}/></>}
      </section><p className="auth-footer">QR Studio</p>
    </main>
  </div>;
}
