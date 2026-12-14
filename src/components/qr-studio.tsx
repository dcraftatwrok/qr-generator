"use client";
import { useDocumentMetadata } from "./hooks/use-document-metadata";
import { useRouter } from "next/navigation";
import { QRDecorationPicker } from "./qr-decoration-picker";
import type { QRLogo, QRShape } from "@/domain/qr-decoration";
import { WelcomeEditor } from "./welcome/welcome-editor";
import { PDFAppearanceEditor } from "./pdf/pdf-appearance-editor";
import { PDFContentEditor } from "./pdf/pdf-content-editor";
import { defaultPDFPage, isPDFPageReady } from "@/domain/pdf-page";
import { FolderPicker } from "./folders/folder-picker";
import { CreateFolderDialog } from "./folders/create-folder-dialog";
import { QRPropertyEditor } from "./qr-property-editor";
import { defaultQRProperties, validateQRProperties, parameterizedURL, requiresDynamic } from "@/domain/qr-properties";
import { qrPropertyMessages } from "@/i18n/qr-property-messages";
import { Select } from "./ui/select";
import { MemberStudioFlow, type StudioStep } from "./member-studio-flow";
import { MobileContentPreview } from "./mobile-content-preview";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { validateConfig, type QRFolder, type QRFolderListing, type SavedQR, type SavedQRConfig } from "@/domain/qr-library";
import { libraryMessages, libraryError } from "@/i18n/library-messages";
import { createLibraryFolder, libraryFetch } from "@/infrastructure/library/client";
import type { QRArtwork } from "@/application/qr-renderer";
import type { FrameId } from "@/domain/qr-design";
import { checkMemberQRAccess } from "@/infrastructure/auth/access-client";
import { downloadBlob } from "@/infrastructure/browser/download";
import { isQRPassword } from "@/domain/qr-password";
import { browserQRRenderer, artworkBlob } from "@/infrastructure/qr-artwork";
import { QRDesignPicker } from "./qr-design-picker";
import { WorkspaceShell } from "./workspace-shell";
import { designMessages } from "@/i18n/design-messages";
import { ArrowDownToLine, ArrowUpRight, Check, ChevronRight, Globe2, Info, QrCode, RotateCcw, ScanLine, Sparkles } from "lucide-react";
import { messages, type Locale } from "@/i18n/messages";
import { qrColors } from "@/presentation/qr-colors";
import { makeContentPayload, isLinkKind, type ContentKind, type ContentValues } from "@/domain/qr-content";
import { contentMessages } from "@/i18n/content-messages";
import { QRTypePicker } from "./qr-type-picker";
import { canUseKind, isGuestKind } from "@/domain/qr-access";
import { QRLoginGate } from "./qr-login-gate";
import { saveStudioDraft, takeStudioDraft, clearStudioDraft } from "@/infrastructure/studio-draft";
import { QRContentFields } from "./qr-content-fields";

export function QRStudio({ publicDomain = "", publicURLOrigin = "", signedIn = false, requestedKind, initialLocale = "th", resume = false, initialRecord, focusType = false }: { publicDomain?: string; publicURLOrigin?: string; signedIn?: boolean; requestedKind?: ContentKind; initialLocale?: Locale; resume?: boolean; initialRecord?: SavedQR; focusType?: boolean }) {
  const router=useRouter();
  const initial = initialRecord?.config;
  const [logo,setLogo]=useState<QRLogo|undefined>(initial?.logo);
  const [logoBusy,setLogoBusy]=useState(false);
  const [decorationReset,setDecorationReset]=useState(0);
  const [hasSelectedKind, setHasSelectedKind] = useState(!!initialRecord || !!requestedKind);
  const [memberStep, setMemberStep] = useState<StudioStep>(focusType ? 1 : initialRecord ? 3 : requestedKind ? 2 : 1);
  const [savedRecord, setSavedRecord] = useState(initialRecord);
  const [recordName, setRecordName] = useState(initialRecord?.name ?? "");
  const [saving, setSaving] = useState(false), [saveError, setSaveError] = useState("");
  const [member, setMember] = useState(signedIn);
  const [welcomePreview,setWelcomePreview]=useState(0);
  const [pdfBusy,setPDFBusy]=useState(false);
  const [pdfPage, setPDFPage] = useState(initial?.pdf ?? defaultPDFPage(initial?.kind === "pdf" ? initial.values.value : ""));
  const [properties, setProperties] = useState(initial?.properties ?? defaultQRProperties());
  const [folderId, setFolderId] = useState(initialRecord?.folderId ?? "");
  const [folders, setFolders] = useState<QRFolder[]>([]);
  const [foldersLoading, setFoldersLoading] = useState(true);
  const [foldersError, setFoldersError] = useState("");
  const [folderRevision, setFolderRevision] = useState(0);
  const [supportsHierarchy, setSupportsHierarchy] = useState(false);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  useEffect(() => {
    if (!member) return;
    let active = true;
    setFoldersLoading(true); setFoldersError("");
    libraryFetch<QRFolderListing>("/folders")
      .then(data => { if (active) { setFolders(data.folders); setSupportsHierarchy(data.supportsHierarchy === true); } })
      .catch(e => { if (active) setFoldersError(e.code ?? "unavailable"); })
      .finally(() => { if (active) setFoldersLoading(false); });
    return () => { active = false; };
  }, [member, folderRevision]);
  const [dynamicMode, setDynamicMode] = useState(!!initial?.redirect || initial?.mode === "dynamic");
  const [supportsCustomURL, setSupportsCustomURL] = useState<boolean | null>(null);
  useEffect(() => {
    if (!member) return;
    let active = true;
    libraryFetch<{ supportsCustomURL: boolean }>("/url-settings").then(data => { if (active) setSupportsCustomURL(data.supportsCustomURL === true); }).catch(() => { if (active) setSupportsCustomURL(false); });
    return () => { active = false; };
  }, [member]);
  const [qrPassword, setQRPassword] = useState("");
  const [gateKind, setGateKind] = useState<ContentKind | null>(requestedKind && !canUseKind(requestedKind, signedIn) ? requestedKind : null);
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const t = messages[locale];
  const dt = designMessages[locale], lt = libraryMessages[locale];
  const [frame, setFrame] = useState<FrameId>(initial?.frame ?? "none");
  const [frameColor, setFrameColor] = useState(initial?.frameColor ?? "#164c42");
  const [brand, setBrand] = useState(initial?.brand ?? "");
  const [customCaption, setCustomCaption] = useState<string | null>(initial?.caption ?? null);
  const caption = customCaption ?? dt.defaultCaption;
  const [kind, setKind] = useState<ContentKind>(initial?.kind ?? (requestedKind && canUseKind(requestedKind, signedIn) ? requestedKind : "url"));
  const [contents, setContents] = useState<Partial<Record<ContentKind, ContentValues>>>(initial ? { [initial.kind]: initial.values } : {});
  const [url, setUrl] = useState(initial?.kind === "url" ? initial.values.value : signedIn ? "" : "https://example.com");
  const [text, setText] = useState(initial?.kind === "text" ? initial.values.value : "");
  const [color, setColor] = useState<string>(initial?.color ?? qrColors[0].value);
  const [shape, setShape] = useState<QRShape>(initial?.shape ?? "square");
  const [size, setSize] = useState(initial?.size ?? 1024);
  const [readyKey, setReadyKey] = useState("");
  const [renderError, setRenderError] = useState(false);
  const [notice, setNotice] = useState<"" | "png" | "svg" | "error">("");
  const [downloading, setDownloading] = useState(false);
  const preview = useRef<HTMLDivElement>(null);
  const artwork = useRef<QRArtwork | null>(null);
  const currentValues = kind === "url" ? {value:url} : kind === "text" ? {value:text} : contents[kind] ?? {};
  const linked = isLinkKind(kind);
  // Existing URL-only PDF records keep their original destination and controls.
  const legacyPDF = savedRecord?.config.kind === "pdf" && !savedRecord.config.pdf;
  const managedPDF = member && kind === "pdf" && !legacyPDF;
  const result = member && linked ? parameterizedURL(currentValues.value ?? "", properties.parameters) : makeContentPayload(kind, currentValues);
  const contentValid = managedPDF ? !pdfBusy && isPDFPageReady(pdfPage) : !!result.data;
  let propertiesValid = true;
  if (member && linked) { try { validateQRProperties(properties); } catch { propertiesValid = false; } }
  const needsPassword = member && linked && properties.passwordEnabled;
  const passwordValid = !needsPassword || !qrPassword && !!savedRecord?.config.properties?.passwordEnabled || isQRPassword(qrPassword);
  const dynamicQR = member && linked && (managedPDF || dynamicMode || requiresDynamic(properties));

  const errors = { ...t.errors, ...contentMessages[locale].errors };
  const payload = canUseKind(kind, member) ? (dynamicQR ? savedRecord?.config.redirect : result.data) : undefined;
  const key = JSON.stringify([payload, color, shape, logo, size, frame, frameColor, brand, caption]);
  const ready = !!payload && readyKey === key;
  const saveConfig: SavedQRConfig = {...(managedPDF ? {pdf:pdfPage} : {}),...(member && linked ? {properties,...(dynamicQR ? {mode:"dynamic" as const}: {})}:{}), kind, values: managedPDF ? {value:pdfPage.source?.type === "url" ? pdfPage.source.url : ""} : kind === "url" ? {value:url} : kind === "text" ? {value:text} : contents[kind] ?? {}, color, shape, ...(logo?{logo}:{}), size, frame, frameColor, brand, caption};
  let savedCurrent = false;
  try { savedCurrent = !!savedRecord && JSON.stringify([recordName, folderId, validateConfig(saveConfig)]) === JSON.stringify([savedRecord.name, savedRecord.folderId ?? "", validateConfig(savedRecord.config)]) && !qrPassword; } catch { /* invalid settings require correction before saving */ }
  const canExport = !logoBusy && (!member || hasSelectedKind) && ready && (!dynamicQR || savedCurrent);
  const propertyLabels = qrPropertyMessages[locale];
  useEffect(()=>{if(focusType)document.querySelector<HTMLButtonElement>('#qr-types button[aria-pressed="true"]')?.focus();},[focusType]);
  async function saveQR() {
    if((member&&!hasSelectedKind)||saving||logoBusy||!contentValid||!propertiesValid||!passwordValid)return;setSaving(true);setSaveError("");
    try {
      const record = await libraryFetch<SavedQR>(savedRecord ? `/${savedRecord.id}` : "", savedRecord ? "PATCH" : "POST", {name:recordName,config:saveConfig,folderId:folderId||null,...(needsPassword && qrPassword ? {password:qrPassword}:{}),...(savedRecord?{version:savedRecord.version}:{})});
      setSavedRecord(record);setQRPassword("");setDynamicMode(!!record.config.redirect);
      router.push(`/my-qr?lang=${locale}&saved=${encodeURIComponent(record.id)}`);
    } catch(e) { setSaveError((e as {code?:string}).code ?? "unavailable"); }
    finally {setSaving(false);}
  }

  const selectionRequest = useRef(0);
  const [typeError, setTypeError] = useState(false);
  const [pendingKind, setPendingKind] = useState<ContentKind | null>(null);
  useEffect(() => {
    if (!resume) return;
    const draft = takeStudioDraft();
    if (!draft) return;
    setUrl(draft.url); setText(draft.text); setColor(draft.color); setShape(draft.shape); setLogo(draft.logo); setSize(draft.size);
    setFrame(draft.frame); setFrameColor(draft.frameColor); setBrand(draft.brand); setCustomCaption(draft.customCaption);
    if (!requestedKind) setKind(draft.kind);
    setHasSelectedKind(true);
  }, [resume, requestedKind]);

  useEffect(() => {
    let active = true;
    async function refreshAccess() {
      const allowed = await checkMemberQRAccess();
      if (!active) return;
      setMember(allowed);
      if (!allowed && !isGuestKind(kind)) { setGateKind(kind); setKind("url"); }
    }
    window.addEventListener("focus", refreshAccess);
    return () => { active = false; window.removeEventListener("focus", refreshAccess); };
  }, [kind]);

  async function selectKind(value: ContentKind) {
    if (savedRecord?.config.redirect && !isLinkKind(value)) { setTypeError(true); return; }
    setTypeError(false);

    const request = ++selectionRequest.current;
    setPendingKind(null);
    if (isGuestKind(value)) { if (!isLinkKind(value)) setProperties(defaultQRProperties()); setKind(value); setHasSelectedKind(true); setNotice(""); if (member) setMemberStep(2); return; }
    if (!member) { setGateKind(value); return; }
    setPendingKind(value);
    const allowed = await checkMemberQRAccess();
    if (request !== selectionRequest.current) return;
    setPendingKind(null);
    if (!allowed) { setMember(false); setGateKind(value); if (!isGuestKind(kind)) setKind("url"); return; }
    if (!isLinkKind(value)) setProperties(defaultQRProperties());
    if (value === "pdf") setProperties(p => ({...p,languages:{enabled:false,rules:[]},countries:{enabled:false,rules:[]},parameters:[]}));
    setKind(value); setHasSelectedKind(true); setNotice(""); setMemberStep(2);
  }
  function rememberDraft() {
    saveStudioDraft({ kind: kind === "text" ? "text" : "url", url, text, color, shape, logo, size, frame, frameColor, brand, customCaption });
  }

  useDocumentMetadata(locale, t.pageTitle, t.description);

  useEffect(() => {
    let disposed = false;
    const target = preview.current;
    setReadyKey("");
    setRenderError(false);
    artwork.current = null;
    target?.replaceChildren();
    if (!payload) return;
    const timer = setTimeout(async () => {
      try {
        const image = await browserQRRenderer.render({ payload, color, shape, logo, size, design: { frame, frameColor, brand, caption } });
        if (disposed || !target) return;
        const svg = new DOMParser().parseFromString(image.svg, "image/svg+xml").documentElement;
        target.replaceChildren(svg);
        artwork.current = image;
        setRenderError(false);
        setReadyKey(key);
      } catch {
        if (!disposed) { setReadyKey(""); setRenderError(true); }
      }
    }, 150);
    return () => { disposed = true; clearTimeout(timer); target?.replaceChildren(); };
  }, [payload, color, shape, logo, size, frame, frameColor, brand, caption, key, member]);

  async function download(extension: "png" | "svg") {
    if (!canExport || !artwork.current || downloading) return;
    setDownloading(true); setNotice("");
    const image = artwork.current;
    try {
      if (!isGuestKind(kind) && !(await checkMemberQRAccess())) { setMember(false); setGateKind(kind); setKind("url"); return; }
      const data = await artworkBlob(image, extension);
      if (!(data instanceof Blob)) throw new Error("Missing QR image");
      downloadBlob(data, `qr-${kind}.${extension}`);
      setNotice(extension);
    } catch { setNotice("error"); }
    finally { setDownloading(false); }
  }

  function reset() {
    setDecorationReset(n=>n+1);
    ++selectionRequest.current; setPendingKind(null); clearStudioDraft();
    setMemberStep(1); setHasSelectedKind(false); setTypeError(false);
    setPDFPage(defaultPDFPage());setWelcomePreview(0);setProperties(defaultQRProperties());setFolderId("");setQRPassword("");setDynamicMode(false);
    setSavedRecord(undefined);setRecordName("");setSaveError("");
    setKind("url"); setUrl("https://example.com"); setText(""); setContents({});
    setColor(qrColors[0].value); setShape("square"); setLogo(undefined); setSize(1024); setNotice("");
    setFrame("none"); setFrameColor("#164c42"); setBrand(""); setCustomCaption(null);
  }

  const typePicker = <>{typeError && <p role="alert" className="field-error">{propertyLabels.linkOnly}</p>}<QRTypePicker kind={member && !hasSelectedKind ? null : kind} locale={locale} signedIn={member} pendingKind={pendingKind} onKind={selectKind} layout={member ? "grid" : "carousel"}/></>;
  const contentFields = <> {managedPDF ? <PDFContentEditor value={pdfPage} onChange={setPDFPage} locale={locale} onBusyChange={setPDFBusy}/> : kind === "url" || kind === "text" ? (
            <div className="field">
              <label htmlFor="payload">{kind === "url" ? t.urlLabel : t.textLabel}<span>{t.required}</span></label>
              {kind === "url" ? <div className="input-wrap"><Globe2 size={18}/><input id="payload" type="url" value={url} onChange={e => { setUrl(e.target.value); setNotice(""); }} placeholder="https://your-website.com" spellCheck={false} aria-invalid={!!result.error} aria-describedby="payload-help"/></div> : <textarea id="payload" value={text} onChange={e => { setText(e.target.value); setNotice(""); }} placeholder={t.textPlaceholder} rows={4} aria-invalid={!!result.error} aria-describedby="payload-help"/>}
              <p id="payload-help" className={result.error ? "field-error" : "field-help"}>{result.error ? errors[result.error] : kind === "url" ? t.urlHelp : t.payloadHelp}</p>
            </div>
            ) : <QRContentFields kind={kind} values={contents[kind] ?? {}} locale={locale} error={result.error ? errors[result.error] : undefined} onChange={(field, value) => { setContents(previous => ({ ...previous, [kind]: { ...previous[kind], [field]: value } })); setNotice(""); }}/>}
</>;
  const designFields = <>            <div className="section-title"><span className="step">{member ? "03" : "02"}</span><div><h2>{t.styleHeading}</h2><p>{t.styleHelp}</p></div></div>
            <div className="design-grid"><fieldset><legend>{t.color}</legend><div className="swatches">{qrColors.map(c => <button key={c.value} aria-label={t.colors[c.id]} aria-pressed={color.toLowerCase() === c.value.toLowerCase()} onClick={() => setColor(c.value)} style={{ background: c.value }} className={color.toLowerCase() === c.value.toLowerCase() ? "swatch active" : "swatch"}>{color.toLowerCase() === c.value.toLowerCase() && <Check size={16}/>}</button>)}</div><label className="custom-qr-color" htmlFor="qr-color"><input id="qr-color" type="color" value={color.toLowerCase()} onChange={event => { if (/^#[0-9a-f]{6}$/i.test(event.target.value)) { setColor(event.target.value); setNotice(""); } }}/><span>{t.customColor}</span></label><span className="color-value">{color.toUpperCase()}</span></fieldset></div>
            <div className="size-field"><label htmlFor="size">{t.size}</label><Select variant="compact" id="size" value={size} onChange={e => setSize(Number(e.target.value))}><option value={512}>512 × 512 px</option><option value={1024}>1024 × 1024 px</option><option value={2048}>2048 × 2048 px</option></Select></div>
            <QRDecorationPicker key={decorationReset} member={member} locale={locale} shape={shape} onShape={setShape} logo={logo} onLogo={setLogo} onBusy={setLogoBusy}/>
            <QRDesignPicker frameColor={frameColor} onFrameColor={value => { setFrameColor(value); setNotice(""); }} locale={locale} frame={frame} brand={brand} caption={caption} onFrame={value => { setFrame(value); setNotice(""); }} onBrand={value => { setBrand(value); setNotice(""); }} onCaption={value => { setCustomCaption(value); setNotice(""); }}/>
</>;
  const qrPreview = <>            <div className="preview-heading"><h2>{t.previewHeading}</h2><span className="live"><span/>{t.live}</span></div>
            <div className="preview-stage"><div className="qr-paper"><div ref={preview} className="qr-image" data-testid="qr-preview" style={{ visibility: ready ? "visible" : "hidden" }}/>{!ready && <div className="preview-placeholder"><QrCode size={42}/><p>{dynamicQR && !savedRecord?.config.redirect ? propertyLabels.saveFirst : result.error ? t.enterData : renderError ? t.renderError : t.generating}</p></div>}</div><span className="scan-caption"><ScanLine size={14}/>{t.scan}</span></div>
{member && savedRecord && !dynamicQR && <p className="member-save-hint">{lt.staticHint}</p>}</>;
  const saveControls = <div className="member-save-action">{kind === "wifi" && <p className="member-save-hint" id="wifi-save-hint">{lt.wifiSave}</p>}<button aria-describedby={kind === "wifi" ? "wifi-save-hint" : undefined} type="button" data-testid="studio-save" className="library-primary" disabled={logoBusy||(!dynamicQR&&!ready)||!contentValid||saving||!recordName.trim()||!propertiesValid||!passwordValid} onClick={saveQR}>{saving?lt.saving:savedRecord?lt.saveChanges:lt.save}</button>{saveError&&<p role="alert" className="library-error">{libraryError(locale,saveError)}</p>}</div>;
  const exportControls = <>            {dynamicQR && !savedCurrent && <p className="qr-properties-notice">{propertyLabels.saveFirst}</p>}
            <div className="export-info"><span>{t.exportHeading}</span><small>{frame === "none" ? t.whiteBackground : dt.artwork} · {size} × {size} px</small></div>
            <button className="download-primary" disabled={!canExport || downloading} onClick={() => download("png")}><ArrowDownToLine size={18}/>{downloading ? t.preparing : t.downloadPNG}<ArrowUpRight size={17}/></button>
            <button className="download-secondary" disabled={!canExport || downloading} onClick={() => download("svg")}><ArrowDownToLine size={16}/>{t.downloadSVG} <span>{frame === "none" ? t.vector : dt.svgNote}</span></button>
            <div role="status" className="download-notice">{notice === "png" ? t.downloadedPNG : notice === "svg" ? t.downloadedSVG : notice === "error" ? t.downloadError : ""}</div>
            <button className="reset" onClick={reset}><RotateCcw size={14}/>{t.reset}</button>
</>;

  return (
    <WorkspaceShell enabled={member} active="create" locale={locale} onLocale={setLocale}><div className="studio">
      {member ? <MemberStudioFlow step={memberStep} onStep={setMemberStep} locale={locale} kind={hasSelectedKind ? kind : null} canDesign={hasSelectedKind && !!contentValid && !!recordName.trim() && propertiesValid && passwordValid} name={recordName} onName={setRecordName}
        typePicker={typePicker} contentFields={contentFields}
        contentSettings={<QRPropertyEditor folderFields={<>
          <FolderPicker locale={locale} folders={folders} value={folderId} onChange={setFolderId} onCreate={()=>setNewFolderOpen(true)} disabled={foldersLoading || !!foldersError}/>
          {foldersLoading && <p role="status" className="field-help">{propertyLabels.loadingFolders}</p>}
          {foldersError && <div role="alert"><p className="library-error">{propertyLabels.folderError}: {libraryError(locale,foldersError)}</p><button type="button" className="library-secondary" onClick={()=>setFolderRevision(n=>n+1)}>{propertyLabels.retry}</button></div>}
        </>} managedPDF={managedPDF} appearanceFields={managedPDF ? <><PDFAppearanceEditor value={pdfPage} onChange={setPDFPage} locale={locale}/><WelcomeEditor value={pdfPage.welcome} onChange={welcome=>setPDFPage(current=>({...current,welcome}))} locale={locale} onPreview={()=>{setWelcomePreview(n=>n+1);requestAnimationFrame(()=>document.querySelector('[data-testid="mobile-content-preview"]')?.scrollIntoView({block:"center",behavior:"auto"}));}}/></> : undefined} locale={locale} kind={kind} value={properties} onChange={setProperties} contentFields={contentFields} password={qrPassword} onPassword={setQRPassword} hasPassword={!!savedRecord?.config.properties?.passwordEnabled} domains={publicDomain ? [{value:publicDomain,label:publicDomain}] : []} dynamicMode={dynamicQR} onDynamicMode={setDynamicMode} publicOrigin={publicURLOrigin} redirect={savedRecord?.config.redirect} supportsCustomURL={supportsCustomURL} error={!propertiesValid || !passwordValid ? propertyLabels.error : undefined}/>}
        designFields={designFields} qrPreview={qrPreview} saveControls={saveControls}
        contentPreview={<MobileContentPreview destinationURL={kind === "url" ? result.data : undefined} welcomePreview={welcomePreview} pdf={managedPDF ? pdfPage : undefined} kind={hasSelectedKind ? kind : null} values={saveConfig.values} valid={!!payload} choosing={memberStep === 1} name={recordName} locale={locale}/>}/>
      : <main>
        <div className="breadcrumb">{t.tools} <ChevronRight size={14}/><span>{t.createQR}</span></div>
        <div className="intro"><div><div className="eyebrow"><Sparkles size={14}/> {t.eyebrow}</div><h1>{t.headline}<span>.</span></h1><p>{t.intro}</p></div><span className="static-badge"><ScanLine size={16}/> {t.staticBadge}</span></div>
        <div className="workspace">
          <aside className="preview-panel" aria-label={t.preview}>{qrPreview}{exportControls}</aside>
          <section className="editor" aria-label={t.settings}>
            <div className="section-title"><span className="step">01</span><div><h2>{t.typeHeading}</h2><p>{t.typeHelp}</p></div></div>
            {typePicker}{contentFields}<div className="divider"/>{designFields}
          </section>
        </div>
        <div className="bottom-note"><Info size={18}/><p><strong>{t.staticHeading}</strong> {t.staticHelp}</p></div>
      </main>}

      {member && newFolderOpen && <CreateFolderDialog locale={locale} folders={folders} supportsHierarchy={supportsHierarchy} initialParentId={folderId} onCreate={createLibraryFolder} onClose={()=>setNewFolderOpen(false)} onCreated={folder=>{setFolders(previous=>[...previous.filter(item=>item.id!==folder.id),folder]);setFolderId(folder.id);setNewFolderOpen(false);}}/>}
      {gateKind && <QRLoginGate kind={gateKind} locale={locale} onDismiss={() => setGateKind(null)} onContinue={rememberDraft}/>}
      <footer><span>qr studio <span className="footer-dot">/</span> {t.footer}</span><span>{t.footerNote}</span></footer>
    </div></WorkspaceShell>
  );
}
