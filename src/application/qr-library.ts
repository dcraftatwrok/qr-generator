import { applyQRChanges, LibraryError, validateDetails, type LibraryPage, type LibraryQuery, type QRDetails, type QRFolder, type QRFolderInput, type QRFolderListing, validateFolderInput, type SavedQR } from "@/domain/qr-library";
export interface QRRepository {
  list(owner: string, query: LibraryQuery): Promise<LibraryPage>;
  get(owner: string, id: string): Promise<SavedQR | null>;
  create(owner: string, details: QRDetails, password?: string, copyFrom?: string): Promise<SavedQR>;
  update(owner: string, id: string, version: number, details: QRDetails, password?: string): Promise<SavedQR>;
  remove(owner: string, id: string, version: number): Promise<void>;
  listFolders(owner: string): Promise<QRFolderListing>;
  createFolder(owner: string, input: QRFolderInput): Promise<QRFolder>;
}
export async function changeQR(repo: QRRepository, owner: string, id: string, input: unknown) {
  const current = await repo.get(owner, id);
  if (!current) throw new LibraryError("missing");
  const { password, ...changes } = input as Record<string, unknown>;
  if (password !== undefined && typeof password !== "string") throw new LibraryError("invalid");
  return repo.update(owner, id, current.version, applyQRChanges(current, changes), password);
}
export async function copyQR(repo: QRRepository, owner: string, id: string, name: string) {
  const current = await repo.get(owner, id);
  if (!current) throw new LibraryError("missing");
  const config = { ...current.config, ...(current.config.redirect ? { mode: "dynamic" as const } : {}), ...(current.config.properties ? { properties: { ...current.config.properties, url: { automatic: true, slug: "" } } } : {}) };
  return repo.create(owner, validateDetails({ ...current, config, name }), undefined, current.id);
}

export async function createQRFolder(repo: QRRepository, owner: string, input: unknown) {
  return repo.createFolder(owner, validateFolderInput(input));
}
