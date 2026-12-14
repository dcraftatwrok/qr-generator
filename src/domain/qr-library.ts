import { isQRShape, validateQRLogo, type QRShape, type QRLogo } from "./qr-decoration";
import { validatePDFPage, type PDFPageConfig } from "./pdf-page";
import { validateQRProperties, requiresDynamic, parameterizedURL, type QRProperties } from "./qr-properties";
import { contentKinds, isLinkKind, makeContentPayload, type ContentKind, type ContentValues } from "./qr-content";
import { frameIds, BRAND_LIMIT, CAPTION_LIMIT, type FrameId } from "./qr-design";

export type SavedQRConfig = { pdf?: PDFPageConfig; mode?: "dynamic"; properties?: QRProperties; redirect?: string; kind: ContentKind; values: ContentValues; color: string; shape: QRShape; logo?: QRLogo; size: number; frame: FrameId; frameColor: string; brand: string; caption: string };
export type QRDetails = { name: string; note: string; tags: string[]; folderId: string | null; favorite: boolean; config: SavedQRConfig };
export type SavedQR = QRDetails & { id: string; version: number; createdAt: string; updatedAt: string };
export type QRFolder = { id: string; name: string; parentId: string | null };
export type QRFolderInput = { name: string; parentId: string | null };
export type QRFolderListing = { folders: QRFolder[]; supportsHierarchy: boolean };
export const MAX_FOLDER_DEPTH = 5;
export type LibraryQuery = { search: string; kind: string; folder: string; favorite: boolean; sort: "newest" | "oldest" | "name"; page: number };
export type LibraryPage = { items: SavedQR[]; total: number; folders: QRFolder[]; supportsHierarchy?: boolean };
export class LibraryError extends Error { constructor(public code: "invalid" | "missing" | "conflict" | "unavailable" | "unauthorized" | "forbidden" | "tooLarge" | "limit" | "folderDepth" | "folderSetupRequired" | "urlTaken" | "urlLocked" | "urlSetupRequired") { super(code); } }
export const isId = (id: unknown): id is string => typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
function bounded(v: unknown, max: number, multiline = false): v is string { return typeof v === "string" && Array.from(v).length <= max && !(multiline ? /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/ : /[\u0000-\u001f\u007f]/).test(v); }
export function validateConfig(raw: unknown): SavedQRConfig {
  if (!object(raw) || !contentKinds.includes(raw.kind as ContentKind) || !object(raw.values)) throw new LibraryError("invalid");
  const kind = raw.kind as ContentKind;
  const fields: Record<string, string[]> = { wifi: ["ssid", "password", "security", "hidden"], vcard: ["firstName", "lastName", "company", "phone", "email", "website"], email: ["email", "subject", "body"], whatsapp: ["phone", "body"], sms: ["phone", "body"] };
  const allowed = fields[kind] ?? ["value"];
  const values: ContentValues = {};
  if (Object.keys(raw.values).some(key => !allowed.includes(key))) throw new LibraryError("invalid");
  for (const [key, value] of Object.entries(raw.values)) { if (typeof value !== "string" || value.length > 3200) throw new LibraryError("invalid"); values[key] = value; }
  let pdf: PDFPageConfig | undefined;
  if (raw.pdf !== undefined) {
    if (kind !== "pdf") throw new LibraryError("invalid");
    try { pdf=validatePDFPage(raw.pdf); } catch { throw new LibraryError("invalid"); }
    values.value=pdf.source?.type === "url" ? pdf.source.url : "";
  }
  if ((!pdf && makeContentPayload(kind, values).error) || typeof raw.color !== "string" || !/^#[a-f\d]{6}$/i.test(raw.color) || typeof raw.frameColor !== "string" || !/^#[a-f\d]{6}$/i.test(raw.frameColor) || !isQRShape(raw.shape) || ![512, 1024, 2048].includes(Number(raw.size)) || typeof raw.size !== "number" || !frameIds.includes(raw.frame as FrameId) || !bounded(raw.brand, BRAND_LIMIT) || !bounded(raw.caption, CAPTION_LIMIT)) throw new LibraryError("invalid");
  if (raw.mode !== undefined && (raw.mode !== "dynamic" || !isLinkKind(kind))) throw new LibraryError("invalid");
  let properties: QRProperties | undefined;
  if (raw.properties !== undefined) {
    try { properties = validateQRProperties(raw.properties); } catch { throw new LibraryError("invalid"); }
    if (!isLinkKind(kind) && (requiresDynamic(properties) || properties.parameters.length)) throw new LibraryError("invalid");
    if (pdf && (properties.languages.enabled || properties.countries.enabled || properties.parameters.length)) throw new LibraryError("invalid");
    if (!pdf && isLinkKind(kind) && parameterizedURL(values.value, properties.parameters).error) throw new LibraryError("invalid");
  }
  let logo: QRLogo | undefined;
  try { logo=validateQRLogo(raw.logo); } catch { throw new LibraryError("invalid"); }
  return { ...(logo ? {logo} : {}), ...(pdf ? {pdf,mode:"dynamic" as const} : {}), ...(raw.mode === "dynamic" ? {mode:"dynamic" as const} : {}), ...(properties ? {properties} : {}), kind, values, color: raw.color, shape: raw.shape as SavedQRConfig["shape"], size: raw.size, frame: raw.frame as FrameId, frameColor: raw.frameColor, brand: raw.brand, caption: raw.caption };
}
export function validateDetails(raw: unknown): QRDetails {
  if (!object(raw) || !bounded(raw.name, 120) || !raw.name.trim() || !bounded(raw.note, 2000, true) || !Array.isArray(raw.tags) || raw.tags.length > 10 || raw.tags.some(t => !bounded(t, 32) || !t.trim()) || typeof raw.favorite !== "boolean" || (raw.folderId !== null && !isId(raw.folderId))) throw new LibraryError("invalid");
  return { name: raw.name.trim(), note: raw.note, tags: [...new Set((raw.tags as string[]).map(t => t.trim()))], favorite: raw.favorite, folderId: raw.folderId, config: validateConfig(raw.config) };
}
export function applyQRChanges(current: SavedQR, input: unknown): QRDetails {
  if (!object(input) || !Number.isInteger(input.version) || input.version !== current.version) throw new LibraryError("conflict");
  if (Object.keys(input).some(k => !["version", "name", "note", "tags", "favorite", "folderId", "config"].includes(k))) throw new LibraryError("invalid");
  return validateDetails({ ...current, ...input });
}
export function folderName(raw: unknown): string { if (!bounded(raw, 80) || !raw.trim()) throw new LibraryError("invalid"); return raw.trim(); }

export function savedPayload(config: SavedQRConfig) {
 if (config.pdf || config.mode === "dynamic" || config.redirect || config.properties && requiresDynamic(config.properties)) return config.redirect ? makeContentPayload("url",{value:config.redirect}) : {error:"urlRequired" as const};
 return config.properties && isLinkKind(config.kind) ? parameterizedURL(config.values.value, config.properties.parameters) : makeContentPayload(config.kind, config.values);
}

export function validateFolderInput(raw: unknown): QRFolderInput {
  if (!object(raw) || Object.keys(raw).some(k => !["name", "parentId"].includes(k))) throw new LibraryError("invalid");
  const parentId = raw.parentId ?? null;
  if (parentId !== null && !isId(parentId)) throw new LibraryError("invalid");
  return { name: folderName(raw.name), parentId };
}
