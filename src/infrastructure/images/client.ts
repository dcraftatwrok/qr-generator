import { IMAGE_MAX_BYTES, validateImageAsset, type ImageAsset } from "@/domain/image-asset";
export class ImageUploadError extends Error {
  constructor(public code: "invalid" | "limit" | "failed") { super(code); }
}
export async function uploadImage(file: File, signal: AbortSignal): Promise<ImageAsset> {
  if (file.size > IMAGE_MAX_BYTES || !/\.(png|jpe?g|webp)$/i.test(file.name)) throw new ImageUploadError("invalid");
  const response = await fetch("/api/library/welcome-assets", {
    method: "POST", credentials: "same-origin", signal,
    headers: { "Content-Type": "application/octet-stream", "X-File-Name": encodeURIComponent(file.name) }, body: file,
  });
  const data = await response.json();
  if (!response.ok) throw new ImageUploadError(data.code === "limit" ? "limit" : ["invalid", "tooLarge"].includes(data.code) ? "invalid" : "failed");
  return validateImageAsset(data);
}
