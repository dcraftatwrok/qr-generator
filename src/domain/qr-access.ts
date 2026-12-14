import { contentKinds, type ContentKind } from "./qr-content";
export function parseContentKind(value: unknown): ContentKind | undefined {
  return typeof value === "string" && contentKinds.includes(value as ContentKind) ? value as ContentKind : undefined;
}
export const isGuestKind = (kind: ContentKind) => kind === "url" || kind === "text";
export const canUseKind = (kind: ContentKind, signedIn: boolean) => isGuestKind(kind) || signedIn;
// Build an internal destination from allowlisted values, never a user-provided URL.
export function studioReturnPath(kind: ContentKind, locale: string) {
  const lang = ["th", "en", "zh-CN"].includes(locale) ? locale : "th";
  return `/?type=${kind}&lang=${lang}&resume=1`;
}
