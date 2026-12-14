export type QRKind = "url" | "text";
export type PayloadError = "urlRequired" | "textRequired" | "urlFormat" | "urlCredentials" | "urlInvalid" | "tooLong";
export type PayloadResult = { data: string; error?: never } | { error: PayloadError; data?: never };
export const MAX_PAYLOAD_BYTES = 800;


export function makePayload(kind: QRKind, input: string): PayloadResult {
  if (!input.trim()) return { error: kind === "url" ? "urlRequired" : "textRequired" };
  let data = input;
  if (kind === "url") {
    data = input.trim();
    if (!/^https?:\/\//i.test(data) || /\s/.test(data)) return { error: "urlFormat" };
    try {
      const url = new URL(data);
      if (!url.hostname || url.username || url.password) return { error: "urlCredentials" };
      data = url.href;
    } catch { return { error: "urlInvalid" }; }
  }
  if (new TextEncoder().encode(data).length > MAX_PAYLOAD_BYTES) return { error: "tooLong" };
  return { data };
}

