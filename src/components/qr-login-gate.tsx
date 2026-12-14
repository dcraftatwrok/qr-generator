"use client";
import { useRef } from "react";
import { useModalDialog } from "./hooks/use-modal-dialog";
import Link from "next/link";
import { ArrowRight, LockKeyhole, X } from "lucide-react";
import type { ContentKind } from "@/domain/qr-content";
import { contentMessages } from "@/i18n/content-messages";
import { accessMessages } from "@/i18n/access-messages";
import { authMessages } from "@/i18n/auth-messages";
import type { Locale } from "@/i18n/messages";
export function QRLoginGate({ kind, locale, onDismiss, onContinue }: { kind: ContentKind; locale: Locale; onDismiss: () => void; onContinue: () => void }) {
  const primary = useRef<HTMLAnchorElement>(null);
  const t = accessMessages[locale], at = authMessages[locale];
  const {ref: dialog, close, dialogProps} = useModalDialog({onClose: onDismiss, initialFocusRef: primary});
  const query = `lang=${locale}&type=${kind}`;
  return <dialog ref={dialog} className="qr-login-gate" aria-labelledby="qr-gate-heading" aria-describedby="qr-gate-detail" {...dialogProps}>
    <div className="qr-gate-card">
      <button type="button" className="qr-gate-close" aria-label={t.close} onClick={close}><X size={20}/></button>
      <div className="qr-gate-icon"><LockKeyhole size={27}/></div>
      <h2 id="qr-gate-heading">{t.heading(contentMessages[locale].labels[kind])}</h2>
      <p id="qr-gate-detail">{t.detail}</p>
      <Link ref={primary} className="auth-submit" href={`/login?${query}`} onClick={onContinue}>{at.login}<ArrowRight size={17}/></Link>
      <p className="qr-gate-register">{at.noAccount} <Link href={`/register?${query}`} onClick={onContinue}>{at.register}</Link></p>
    </div>
  </dialog>;
}
