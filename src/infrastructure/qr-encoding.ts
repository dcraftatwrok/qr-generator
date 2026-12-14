// qr-code-styling 1.9.2 bundles qrcode-generator's low-byte encoder.
// Pass UTF-8 as a byte string in explicit Byte mode to preserve Unicode.
// Keep the original text in the form; recheck this adapter when upgrading.
export function toQRByteString(data: string): string {
  return Array.from(new TextEncoder().encode(data), byte => String.fromCharCode(byte)).join("");
}
