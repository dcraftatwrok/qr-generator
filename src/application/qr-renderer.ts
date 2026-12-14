import type { QRShape, QRLogo } from "@/domain/qr-decoration";
import type { QRDesign } from "@/domain/qr-design";

export type QRRenderRequest = {
  payload: string;
  color: string;
  shape: QRShape;
  logo?: QRLogo;
  size: number;
  design: QRDesign;
};

// Portable image data; browser objects and QR vendor types stay in the adapter.
export type QRArtwork = { svg: string; size: number };
export interface QRRenderer {
  render(request: QRRenderRequest): Promise<QRArtwork>;
}
