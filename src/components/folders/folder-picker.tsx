import type { QRFolder } from "@/domain/qr-library";
import type { Locale } from "@/i18n/messages";
import { libraryMessages } from "@/i18n/library-messages";
import { Select } from "../ui/select";
import { folderOptions } from "./folder-options";

export function FolderPicker({ locale, folders, value, onChange, onCreate, disabled = false }: {
  locale: Locale; folders: QRFolder[]; value: string; onChange: (id: string) => void; onCreate?: () => void; disabled?: boolean;
}) {
  const t = libraryMessages[locale];
  return <Select aria-label={t.folder} value={value} disabled={disabled} onChange={e => {
    if (e.target.value === "create-folder") onCreate?.(); else onChange(e.target.value);
  }}>
    {onCreate && <option value="create-folder">＋ {t.newFolder}</option>}
    <option value="">{t.noFolder}</option>
    {folderOptions(folders).map(folder => <option key={folder.id} value={folder.id}>{folder.label}</option>)}
  </Select>;
}
