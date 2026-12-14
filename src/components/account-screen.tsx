"use client";
import { useDocumentMetadata } from "./hooks/use-document-metadata";
import { useState } from "react";
import { GoogleButton } from "./auth/google-button";
import { browserAuth } from "@/infrastructure/auth/client";
import type { AuthError } from "@/domain/auth";
import { NewQRLink } from "./new-qr-link";
import { Check, UserRound } from "lucide-react";
import { WorkspaceShell } from "./workspace-shell";
import { authMessages } from "@/i18n/auth-messages";
import type { Locale } from "@/i18n/messages";
export function AccountScreen({ email, verified, initialLocale, googleLinked = null, initialError = null }: { email: string; verified: boolean; initialLocale: Locale; googleLinked?: boolean | null; initialError?: AuthError | null }) {
  const [locale, setLocale] = useState(initialLocale);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AuthError | null>(initialError);
  const t = authMessages[locale];
  async function connectGoogle() {
    if (pending || googleLinked !== false) return;
    setPending(true); setError(null);
    const result = await browserAuth.linkGoogle(`${window.location.origin}/account?lang=${locale}`);
    if (result.error) { setError(result.error); setPending(false); }
  }
  useDocumentMetadata(locale, `${t.account} — QR Studio`);
  return <WorkspaceShell enabled active="account" locale={locale} onLocale={setLocale}><div className="auth-page member-account"><main className="auth-main"><section className="auth-card account-card">
    <div className="auth-mark"><UserRound size={28}/></div><h1>{t.account}</h1><p className="auth-subtitle">{t.signedIn}</p>
    <p className="account-email">{email}</p><p className="account-verification">{verified && <Check size={16}/>} {verified ? t.verified : t.unverified}</p>
    <NewQRLink locale={locale} className="auth-submit">{t.createQR}</NewQRLink>
    <div className="account-google">
      {googleLinked === true ? <p className="account-verification"><Check size={16} aria-hidden="true"/>{t.googleLinked}</p> : googleLinked === false ? <>
        <p className="auth-help">{t.googleLinkHelp}</p>
        <GoogleButton disabled={pending} onClick={connectGoogle} label={pending ? t.pending : t.googleLink}/>
      </> : <p role="status" className="auth-help">{t.errors.unavailable}</p>}
      {error && <p role="alert" className="auth-error">{t.errors[error]}</p>}
    </div>
  </section></main></div></WorkspaceShell>;
}
