import { expect, it } from 'vitest';
import { isQRPassword } from './qr-password';
it('uses the same QR visitor password boundaries for editor and server without accepting non-text values', () => {
  for (const value of [undefined, null, 12345678, '', 'x'.repeat(7), 'x'.repeat(129)]) expect(isQRPassword(value)).toBe(false);
  for (const value of ['x'.repeat(8), 'x'.repeat(128), 'รหัสผ่านของฉัน']) expect(isQRPassword(value)).toBe(true);
});
