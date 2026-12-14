// Compatibility exports; new code imports the owning layer directly.
export { makePayload, MAX_PAYLOAD_BYTES } from "../domain/qr-payload";
export type { QRKind, PayloadError, PayloadResult } from "../domain/qr-payload";
export { toQRByteString } from "../infrastructure/qr-encoding";
export { qrColors } from "../presentation/qr-colors";
