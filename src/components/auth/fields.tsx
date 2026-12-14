"use client";
import { useState } from "react";
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from "@/domain/auth";
import { authMessages } from "@/i18n/auth-messages";
import type { Locale } from "@/i18n/messages";
type Field = { value: string; onChange(value: string): void; disabled: boolean; invalid?: boolean; locale: Locale };
export function AuthEmailField({ value, onChange, disabled, invalid, locale }: Field) {
  return <div className="auth-field"><label htmlFor="email">{authMessages[locale].email}</label><div className="auth-input"><Mail size={18} aria-hidden="true"/><input id="email" type="email" autoComplete="email" inputMode="email" maxLength={254} required placeholder="you@example.com" value={value} onChange={e => onChange(e.target.value)} disabled={disabled} aria-invalid={invalid} aria-describedby={invalid ? "auth-error" : undefined}/></div></div>;
}
export function AuthPasswordField({ value, onChange, disabled, invalid, locale, id = "password", label, newPassword = false }: Field & { id?: string; label?: string; newPassword?: boolean }) {
  const [visible, setVisible] = useState(false), t = authMessages[locale];
  return <div className="auth-field"><label htmlFor={id}>{label ?? t.password}</label><div className="auth-input"><LockKeyhole size={18} aria-hidden="true"/><input id={id} type={visible ? "text" : "password"} autoComplete={newPassword ? "new-password" : "current-password"} required minLength={newPassword ? MIN_PASSWORD_LENGTH : undefined} maxLength={MAX_PASSWORD_LENGTH} value={value} onChange={e => onChange(e.target.value)} disabled={disabled} aria-invalid={invalid} aria-describedby={invalid ? "auth-error" : newPassword ? `${id}-help` : undefined}/><button type="button" className="password-toggle" aria-label={visible ? t.hidePassword : t.showPassword} aria-pressed={visible} onClick={() => setVisible(!visible)} disabled={disabled}>{visible ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div>{newPassword && <p id={`${id}-help`} className="auth-help">{t.passwordHelp}</p>}</div>;
}
