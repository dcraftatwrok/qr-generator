import { makePayload, type PayloadError } from "./qr-payload";

export const contentKinds = ["url", "text", "pdf", "image", "vcardPlus", "video", "links", "vcard", "whatsapp", "social", "wifi", "mp3", "email", "business", "coupon", "app", "landing", "product", "menu", "feedback", "sms", "playlist", "barcode"] as const;
export type ContentKind = typeof contentKinds[number];
export type ContentValues = Record<string, string>;
export type ContentError = PayloadError | "requiredFields" | "invalidPhone" | "invalidEmail" | "invalidWifi" | "invalidField";
export type ContentResult = { data: string; error?: never } | { data?: never; error: ContentError };
export const isLinkKind = (kind: ContentKind) => !["text", "vcard", "whatsapp", "wifi", "email", "sms", "barcode"].includes(kind);
const emailValid = (value: string) => /^[^\s@,;?&#]+@[^\s@,;?&#]+\.[^\s@,;?&#]+$/.test(value);
const phone = (value: string) => value.replace(/[ ()-]/g, "");
const internationalPhone = (value: string) => /^\+[1-9]\d{5,14}$/.test(value);
const controls = /[\u0000-\u001f\u007f]/;
const escapeWifi = (value: string) => value.replace(/[\\;,:\"]/g, "\\$&");
const escapeCard = (value: string) => value.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/[,;]/g, "\\$&");
const crlf = (value: string) => value.replace(/\r\n|\r|\n/g, "\r\n");

// vCard 3.0 content lines are folded at 75 UTF-8 octets, without splitting a code point.
function foldCard(line: string): string {
  let result = "", length = 0;
  for (const char of line) {
    const cp = char.codePointAt(0)!;
    const bytes = cp <= 0x7f ? 1 : cp <= 0x7ff ? 2 : cp <= 0xffff ? 3 : 4;
    if (length + bytes > 75) { result += "\r\n "; length = 1; }
    result += char; length += bytes;
  }
  return result;
}

export function makeContentPayload(kind: ContentKind, values: ContentValues): ContentResult {
  const get = (key: string) => values[key] ?? "";
  // Reject unmatched UTF-16 surrogates before percent-encoding URI components.
  if (Object.values(values).some(value => Array.from(value).some(char => { const cp = char.codePointAt(0)!; return cp >= 0xd800 && cp <= 0xdfff; }))) return { error: "invalidField" };
  if (isLinkKind(kind)) return makePayload("url", get("value"));
  if (kind === "text" || kind === "barcode") return makePayload("text", get("value"));
  // Reject controls in single-line fields before serializing any structured format.
  if (Object.entries(values).some(([key, value]) => key !== "body" && controls.test(value))) return { error: "invalidField" };
  if (kind === "wifi") {
    const ssid = get("ssid"), password = get("password"), security = get("security") || "WPA";
    if (!ssid || (security !== "nopass" && !password)) return { error: "requiredFields" };
    if (!["WPA", "WEP", "nopass"].includes(security) || new TextEncoder().encode(ssid).length > 32) return { error: "invalidWifi" };
    if (security === "WPA" && !((password.length >= 8 && password.length <= 63) || /^[a-f\d]{64}$/i.test(password))) return { error: "invalidWifi" };
    if (security === "WEP" && !([5, 13].includes(password.length) && /^[\x20-\x7e]+$/.test(password)) && !/^(?:[a-f\d]{10}|[a-f\d]{26})$/i.test(password)) return { error: "invalidWifi" };
    const data = `WIFI:T:${security};S:${escapeWifi(ssid)};${security === "nopass" ? "" : `P:${escapeWifi(password)};`}${get("hidden") === "true" ? "H:true;" : ""};`;
    return makePayload("text", data);
  }
  if (kind === "vcard") {
    if (!get("firstName").trim()) return { error: "requiredFields" };
    if (get("email") && !emailValid(get("email"))) return { error: "invalidEmail" };
    const number = phone(get("phone"));
    if (number && !/^\+?\d{3,15}$/.test(number)) return { error: "invalidPhone" };
    const website = get("website") ? makePayload("url", get("website")) : null;
    if (website?.error) return website;
    const lines = ["BEGIN:VCARD", "VERSION:3.0", `N:${escapeCard(get("lastName"))};${escapeCard(get("firstName"))};;;`, `FN:${escapeCard([get("firstName"), get("lastName")].filter(Boolean).join(" "))}`];
    if (get("company")) lines.push(`ORG:${escapeCard(get("company"))}`);
    if (number) lines.push(`TEL;TYPE=CELL:${number}`);
    if (get("email")) lines.push(`EMAIL:${escapeCard(get("email"))}`);
    if (website?.data) lines.push(`URL:${website.data}`);
    lines.push("END:VCARD");
    return makePayload("text", lines.map(foldCard).join("\r\n"));
  }
  if (kind === "email") {
    if (!get("email")) return { error: "requiredFields" };
    if (!emailValid(get("email"))) return { error: "invalidEmail" };
    const query = [get("subject") ? `subject=${encodeURIComponent(get("subject"))}` : "", get("body") ? `body=${encodeURIComponent(crlf(get("body")))}` : ""].filter(Boolean).join("&");
    return makePayload("text", `mailto:${encodeURIComponent(get("email")).replace(/%40/g, "@")}${query ? `?${query}` : ""}`);
  }
  const number = phone(get("phone"));
  if (!number) return { error: "requiredFields" };
  if (!internationalPhone(number)) return { error: "invalidPhone" };
  const body = get("body");
  if (kind === "whatsapp") return makePayload("text", `https://wa.me/${number.slice(1)}${body ? `?text=${encodeURIComponent(body)}` : ""}`);
  return makePayload("text", `sms:${number}${body ? `?body=${encodeURIComponent(body)}` : ""}`);
}
