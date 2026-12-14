import { ChevronDown, ChevronRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function SettingsCard({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return <section aria-label={label} className={`qr-settings-card qr-settings-card-static ${className}`}><div className="qr-settings-body">{children}</div></section>;
}

export function SettingsSection({ title, description, icon: Icon, children, open = true }: { title: string; description: string; icon: LucideIcon; children: ReactNode; open?: boolean }) {
  return <details className="qr-settings-card qr-settings-section" open={open}><summary><span className="qr-settings-icon"><Icon size={22}/></span><span><strong>{title}</strong><small>{description}</small></span><ChevronDown className="qr-settings-chevron" size={18}/></summary><div className="qr-settings-body">{children}</div></details>;
}
export function SettingsRow({ title, children }: { title: string; children: ReactNode }) {
  return <details className="qr-settings-row"><summary><ChevronRight size={18}/><strong>{title}</strong></summary><div>{children}</div></details>;
}
export function SettingsToggle({ label, checked, onChange, disabled = false, description }: { label: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean; description?: string }) {
  return <label className="qr-settings-toggle"><input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={e => onChange(e.target.checked)}/><span className="qr-toggle-track" aria-hidden="true"/><span>{label}{description && <small>{description}</small>}</span></label>;
}
