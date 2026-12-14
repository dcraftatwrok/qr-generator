// QR visitor passwords are a separate policy from account credentials and Wi-Fi payloads.
export const QR_PASSWORD_MIN_LENGTH = 8;
export const QR_PASSWORD_MAX_LENGTH = 128;
export function isQRPassword(value: unknown): value is string {
  return typeof value === "string" && value.length >= QR_PASSWORD_MIN_LENGTH && value.length <= QR_PASSWORD_MAX_LENGTH;
}
