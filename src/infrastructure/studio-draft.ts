"use client";
import { isQRShape, validateQRLogo, type QRShape, type QRLogo } from "@/domain/qr-decoration";
import { frameIds, type FrameId } from "@/domain/qr-design";
// Saved only when leaving for authentication. No auth/session or member form data.
export type StudioDraft = { kind: "url" | "text"; url: string; text: string; color: string; shape: QRShape; logo?: QRLogo; size: number; frame: FrameId; frameColor: string; brand: string; customCaption: string | null };
const key = "qr-studio.auth-draft.v1";
let memory: { at: number; value: StudioDraft } | null = null;
export function saveStudioDraft(value: StudioDraft) {
  memory = { at: Date.now(), value };
  try { sessionStorage.setItem(key, JSON.stringify(memory)); } catch { /* In-memory fallback for client navigation. */ }
}
export function clearStudioDraft() { memory = null; try { sessionStorage.removeItem(key); } catch { /* Storage unavailable. */ } }
export function takeStudioDraft(): StudioDraft | null {
  let candidate: unknown = memory;
  try { const raw = sessionStorage.getItem(key); if (raw && raw.length <= 65536) candidate = JSON.parse(raw); } catch { /* Use in-memory copy. */ }
  clearStudioDraft();
  if (!candidate || typeof candidate !== "object" || !("at" in candidate) || typeof candidate.at !== "number" || Date.now() - candidate.at > 30 * 60 * 1000 || candidate.at > Date.now()) return null;
  if (!("value" in candidate) || !candidate.value || typeof candidate.value !== "object") return null;
  const d = candidate.value as Partial<StudioDraft>;
  if (!["url", "text"].includes(d.kind ?? "") || typeof d.url !== "string" || typeof d.text !== "string" || typeof d.brand !== "string" || !(d.customCaption === null || typeof d.customCaption === "string")) return null;
  if (![d.color, d.frameColor].every(value => typeof value === "string" && /^#[a-f\d]{6}$/i.test(value)) || !isQRShape(d.shape) || ![512, 1024, 2048].includes(d.size ?? 0) || !frameIds.includes(d.frame as FrameId)) return null;
  try { d.logo=validateQRLogo(d.logo); } catch { return null; }
  return d as StudioDraft;
}
