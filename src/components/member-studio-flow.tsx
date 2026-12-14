"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, LayoutGrid } from "lucide-react";
import { studioFlowMessages } from "@/i18n/studio-flow-messages";
import { libraryMessages } from "@/i18n/library-messages";
import { contentMessages } from "@/i18n/content-messages";
import type { ContentKind } from "@/domain/qr-content";
import type { Locale } from "@/i18n/messages";
import { SettingsCard } from "./ui/settings-section";
export type StudioStep = 1 | 2 | 3;

export function MemberStudioFlow({ step, onStep, locale, kind, canDesign, name, onName, typePicker, contentFields, contentSettings, designFields, contentPreview, qrPreview, saveControls }: {
  step: StudioStep; onStep: (step: StudioStep) => void; locale: Locale; kind: ContentKind | null; canDesign: boolean;
  name: string; onName: (name: string) => void; typePicker: ReactNode; contentFields: ReactNode; contentSettings?: ReactNode; designFields: ReactNode;
  contentPreview: ReactNode; qrPreview: ReactNode; saveControls: ReactNode;
}) {
  const t = studioFlowMessages[locale], lt = libraryMessages[locale];
  const heading = useRef<HTMLHeadingElement>(null), previousStep = useRef(step);
  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [step]);
  return <main className="member-flow" data-step={step}>
    <div className="member-flow-toolbar">
      <nav aria-label={t.navigation} className="member-flow-steps">
        {t.steps.map((label, index) => <button type="button" key={index} data-testid={`studio-step-${index + 1}`} aria-current={step === index + 1 ? "step" : undefined} disabled={index > 0 && !kind || index === 2 && !canDesign} onClick={() => onStep((index + 1) as StudioStep)}><span>{step > index + 1 ? <Check size={15}/> : index + 1}</span><strong>{label}</strong></button>)}
      </nav>
      {step > 1 && <div className="member-flow-navigation"><button type="button" className="library-secondary" data-testid="studio-choose-type" onClick={() => onStep(1)}><LayoutGrid size={16}/>{t.steps[0]}</button><button type="button" className="library-secondary" onClick={() => onStep((step - 1) as StudioStep)}><ArrowLeft size={16}/>{t.back}</button>{step < 3 && <button type="button" className="library-primary" data-testid="studio-next" disabled={step === 2 && !canDesign} onClick={() => onStep((step + 1) as StudioStep)}>{t.next}<ArrowRight size={16}/></button>}{step === 3 && saveControls}</div>}
    </div>
    <header className="member-flow-intro"><h1 ref={heading} tabIndex={-1}>{t.titles[step - 1]}</h1><p>{t.hints[step - 1]}</p></header>
    <div className="member-flow-layout">
      <section className="member-flow-editor" aria-label={t.steps[step - 1]}>
        <div hidden={step !== 1} className="member-flow-types">{typePicker}</div>
        <div hidden={step !== 2}>
          <SettingsCard label={lt.name} className="member-name-card"><label className="library-field member-name-field" htmlFor="qr-name">{lt.name}<input id="qr-name" maxLength={120} value={name} onChange={e => onName(e.target.value)} placeholder={lt.untitled} aria-describedby="member-name-help"/><small id="member-name-help">{t.nameHint}</small></label></SettingsCard>
          <div className="member-type-summary"><span>{t.typeSummary}: <strong>{kind && contentMessages[locale].labels[kind]}</strong></span></div>
          {contentSettings ?? <details className="member-content-section" open><summary>{t.basic}<ChevronDown size={18}/></summary><div>{contentFields}</div></details>}
          {!canDesign && <p className="member-flow-hint">{t.complete}</p>}
        </div>
        <div hidden={step !== 3}>{designFields}</div>
      </section>
      <aside className="preview-panel member-flow-preview" aria-label={step === 3 ? t.steps[2] : t.contentPreview}>
        <div hidden={step === 3}><div className="member-preview-heading"><h2>{t.contentPreview}</h2>{kind && <span>{contentMessages[locale].labels[kind]}</span>}</div>{contentPreview}</div>
        <div hidden={step !== 3}>{qrPreview}<button className="member-edit-content" type="button" onClick={() => onStep(2)}>{t.editContent}</button></div>
      </aside>
    </div>
  </main>;
}
