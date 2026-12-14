"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { NewQRLink } from "./new-qr-link";
import { useRouter } from "next/navigation";
import { LayoutGrid, LogOut, Menu, PanelLeftClose, PanelLeftOpen, QrCode, ScanLine, UserRound, X } from "lucide-react";
import { useModalDialog } from "./hooks/use-modal-dialog";
import { AppHeader } from "./app-header";
import { LanguagePicker } from "./language-picker";
import { authMessages } from "@/i18n/auth-messages";
import { libraryMessages } from "@/i18n/library-messages";
import { shellMessages } from "@/i18n/shell-messages";
import { messages, type Locale } from "@/i18n/messages";
import { browserAuth } from "@/infrastructure/auth/client";

type ActivePage = "create" | "account" | "library";
const preferenceKey = "qr-studio.sidebar.collapsed";

function MobileDrawer({ children, label, closeLabel, onClose }: { children: ReactNode; label: string; closeLabel: string; onClose: () => void }) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const {ref: dialog, close, dialogProps} = useModalDialog({onClose, initialFocusRef: closeButton, closeOnMediaQuery: "(min-width: 1024px)", fallbackFocus: ".sidebar-toggle"});
  return <dialog ref={dialog} id="member-mobile-menu" className="member-drawer" aria-label={label} {...dialogProps}>
    <div className="drawer-surface"><button ref={closeButton} className="drawer-close" type="button" onClick={close} aria-label={closeLabel}><X size={21}/></button>{children}</div>
  </dialog>;
}

export function WorkspaceShell({ enabled, active, locale, onLocale, children }: { enabled: boolean; active: ActivePage; locale: Locale; onLocale: (locale: Locale) => void; children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false), [mobileOpen, setMobileOpen] = useState(false);
  const [pending, setPending] = useState(false), [error, setError] = useState(false);
  const router = useRouter(), t = shellMessages[locale], at = authMessages[locale];
  useEffect(() => { try { setCollapsed(localStorage.getItem(preferenceKey) === "true"); } catch { /* Optional layout preference. */ } }, []);
  useEffect(() => { if (!enabled) setMobileOpen(false); }, [enabled]);
  function toggle() {
    const next = !collapsed; setCollapsed(next);
    try { localStorage.setItem(preferenceKey, String(next)); } catch { /* Keep the in-memory preference. */ }
  }
  async function signOut() {
    if (pending) return;
    setPending(true); setError(false);
    const result = await browserAuth.signOut();
    if (result.error) { setError(true); setPending(false); return; }
    setMobileOpen(false); router.replace(`/login?lang=${locale}`); router.refresh();
  }
  function navigation(drawer = false) {
    const link = (page: ActivePage, href: string, label: string, icon: ReactNode) => {
      const props = { className: `member-nav-link${active === page ? " is-active" : ""}`, "aria-current": active === page ? "page" as const : undefined, "aria-label": label, onClick: () => setMobileOpen(false) };
      const content = <>{icon}<span className="member-nav-label">{label}</span>{!drawer && <span className="member-nav-tooltip" aria-hidden="true">{label}</span>}</>;
      return page === "create" ? <NewQRLink locale={locale} {...props}>{content}</NewQRLink> : <Link href={href} {...props}>{content}</Link>;
    };
    return <>
      <div className="sidebar-brand-row"><Link href={`/?lang=${locale}`} className="sidebar-brand" aria-label={messages[locale].home} onClick={() => setMobileOpen(false)}><span className="sidebar-brand-icon"><QrCode size={23}/></span><span className="sidebar-brand-word">qr<span>studio</span></span></Link></div>
      <nav className="member-navigation" aria-label={t.navigation}>
        <div className="member-nav-top">{link("create", `/?lang=${locale}`, t.create, <ScanLine size={20}/>)}{link("library", `/my-qr?lang=${locale}`, libraryMessages[locale].title, <LayoutGrid size={20}/>)}</div>
        <div className="member-nav-bottom">{link("account", `/account?lang=${locale}`, at.account, <UserRound size={20}/>)}</div>
      </nav>
      <div className="sidebar-bottom"><button type="button" className="member-nav-link sidebar-signout" aria-label={pending ? at.pending : at.signOut} disabled={pending} onClick={signOut}><LogOut size={20}/><span className="member-nav-label">{pending ? at.pending : at.signOut}</span>{!drawer && <span className="member-nav-tooltip" aria-hidden="true">{at.signOut}</span>}</button>{error && <p className="sidebar-error" role="alert">{at.errors.unavailable}</p>}</div>
    </>;
  }
  return <div className={`app-shell${enabled ? " member-shell" : ""}${collapsed ? " sidebar-collapsed" : ""}`}>
    {enabled && <aside id="member-sidebar" className="member-sidebar">{navigation()}</aside>}
    <div className="shell-body">
      {enabled ? <header className="member-topbar">
        <div className="member-topbar-leading">
          <button type="button" className="sidebar-toggle shell-icon-button" onClick={toggle} aria-label={collapsed ? t.expand : t.collapse} aria-expanded={!collapsed} aria-controls="member-sidebar">{collapsed ? <PanelLeftOpen size={21}/> : <PanelLeftClose size={21}/>}</button>
          <button type="button" className="mobile-menu-toggle shell-icon-button" onClick={() => setMobileOpen(true)} aria-label={t.open} aria-expanded={mobileOpen} aria-controls="member-mobile-menu" aria-haspopup="dialog"><Menu size={22}/></button>
          <span className="member-page-title">{active === "create" ? t.create : active === "library" ? libraryMessages[locale].title : at.account}</span>
        </div>
        <div className="member-topbar-trailing"><LanguagePicker locale={locale} onLocale={onLocale}/><span className="member-avatar" title={t.member}><UserRound size={19}/><span className="sr-only">{t.member}</span></span></div>
      </header> : <AppHeader locale={locale} onLocale={onLocale}/>}
      {children}
    </div>
    {enabled && mobileOpen && <MobileDrawer label={t.navigation} closeLabel={t.close} onClose={() => setMobileOpen(false)}>{navigation(true)}</MobileDrawer>}
  </div>;
}
