"use client";
import { useRef, useState } from "react";
import { MAX_FOLDER_DEPTH, validateFolderInput, type QRFolder, type QRFolderInput } from "@/domain/qr-library";
import type { Locale } from "@/i18n/messages";
import { libraryMessages, libraryError } from "@/i18n/library-messages";
import { LibraryDialog } from "../library-dialog";
import { SettingsToggle } from "../ui/settings-section";
import { Select } from "../ui/select";
import { folderOptions } from "./folder-options";

export function CreateFolderDialog({ locale, folders, supportsHierarchy, initialParentId = "", onCreate, onCreated, onClose }: {
  locale: Locale; folders: QRFolder[]; supportsHierarchy: boolean; initialParentId?: string;
  onCreate: (input: QRFolderInput) => Promise<QRFolder>; onCreated: (folder: QRFolder) => void; onClose: () => void;
}) {
  const nameRef = useRef<HTMLInputElement>(null);
  const t = libraryMessages[locale], parents = folderOptions(folders).filter(folder => folder.depth < MAX_FOLDER_DEPTH);
  const [name, setName] = useState(""), [nested, setNested] = useState(false), [parentId, setParentId] = useState(initialParentId);
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  let valid = true;
  try { validateFolderInput({ name, parentId: nested ? parentId : null }); if (nested && !parents.some(p => p.id === parentId)) valid = false; } catch { valid = false; }
  async function submit() {
    if (!valid || busy) return;
    setBusy(true); setError("");
    try { const folder = await onCreate(validateFolderInput({ name, parentId: nested ? parentId : null })); onCreated(folder); }
    catch (e) { setError((e as { code?: string }).code ?? "unavailable"); setBusy(false); }
  }
  return <LibraryDialog initialFocusRef={nameRef} title={t.newFolder} closeLabel={t.close} dismissible={!busy} onClose={onClose}>
    <form onSubmit={e => { e.preventDefault(); void submit(); }}>
      <label className="library-field">{t.folderName}<input ref={nameRef} required maxLength={80} value={name} disabled={busy} onChange={e => setName(e.target.value)}/></label>
      <SettingsToggle label={t.subfolder} checked={nested} disabled={busy || !supportsHierarchy || !parents.length} onChange={setNested}/>
      {!supportsHierarchy ? <p className="field-help">{t.folderSetupRequired}</p> : !parents.length && <p className="field-help">{t.parentNeeded}</p>}
      {nested && <label className="library-field">{t.parentFolder}<Select value={parentId} disabled={busy} onChange={e => setParentId(e.target.value)}><option value="">{t.chooseParent}</option>{parents.map(parent => <option key={parent.id} value={parent.id}>{parent.label}</option>)}</Select></label>}
      {error && <p role="alert" className="library-error">{libraryError(locale, error)}</p>}
      {busy && <p role="status">{t.busy}</p>}
      <div className="library-dialog-footer"><button type="button" className="library-secondary" disabled={busy} onClick={onClose}>{t.cancel}</button><button type="submit" className="library-primary" disabled={!valid || busy}>{t.createFolderConfirm}</button></div>
    </form>
  </LibraryDialog>;
}
