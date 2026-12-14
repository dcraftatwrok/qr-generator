"use client";
import Link from "next/link";
import { LogIn, QrCode, UserRound } from "lucide-react";
import { messages, type Locale } from "@/i18n/messages";
import { LanguagePicker } from "./language-picker";
import { authMessages } from "@/i18n/auth-messages";

export function AppHeader({ locale, onLocale, showAccount = true, signedIn = false }: { locale: Locale; onLocale: (locale: Locale) => void; showAccount?: boolean; signedIn?: boolean }) {
  return <header className="topbar">
    <Link href="/" className="brand" aria-label={messages[locale].home}><span className="brand-icon"><QrCode size={24}/></span>qr<span className="brand-light">studio</span><span className="beta">BETA</span></Link>
    <div className="header-actions">
      <LanguagePicker locale={locale} onLocale={onLocale}/>
      {showAccount && <Link className="login-button" href={`${signedIn ? "/account" : "/login"}?lang=${locale}`}>
        {signedIn ? <UserRound size={16} aria-hidden="true"/> : <LogIn size={16} aria-hidden="true"/>}
        {signedIn ? authMessages[locale].account : authMessages[locale].login}
      </Link>}
    </div>
  </header>;
}
