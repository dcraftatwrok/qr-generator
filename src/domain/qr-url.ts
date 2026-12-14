export type QRURLSettings = { automatic: boolean; slug: string };
export const defaultQRURL = (): QRURLSettings => ({ automatic: true, slug: "" });
export const isCustomSlug = (value: unknown): boolean => typeof value === "string"
  && !/[^a-z0-9-]/.test(value) && /^[a-z0-9](?:[a-z0-9-]{1,62}[a-z0-9])$/.test(value);
export const isPublicQRId = (value: string) => isCustomSlug(value) || value.length === 36 && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export function validateQRURL(raw: unknown): QRURLSettings {
  if (raw === undefined) return defaultQRURL();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("invalidURLSettings");
  const value = raw as Record<string, unknown>;
  if (Object.keys(value).some(key => !["automatic", "slug"].includes(key)) || typeof value.automatic !== "boolean"
    || typeof value.slug !== "string" || value.slug.length > 64 || (!value.automatic && !isCustomSlug(value.slug))) throw new Error("invalidURLSettings");
  return { automatic: value.automatic, slug: value.automatic ? "" : value.slug };
}
