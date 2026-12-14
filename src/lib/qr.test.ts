import { describe, expect, it } from "vitest";
import { makePayload } from "./qr";

describe("QR payload", () => {
  it("preserves Thai, emoji, whitespace and line breaks in text", () => {
    const text = " สวัสดี 👋\nบรรทัดที่สอง ";
    expect(makePayload("text", text)).toEqual({ data: text });
  });
  it("preserves mixed Thai, English, Chinese and markup as text", () => {
    const text = ' สวัสดี Hello 你好 中文 👋\n<img src=x onerror=alert(1)> ';
    expect(makePayload("text", text)).toEqual({ data: text });
  });
  it("returns language-independent errors", () => {
    expect(makePayload("text", " ")).toEqual({ error: "textRequired" });
    expect(makePayload("url", "javascript:alert(1)")).toEqual({ error: "urlFormat" });
    expect(makePayload("text", "中".repeat(267))).toEqual({ error: "tooLong" });
  });
  it("normalizes web URLs and preserves query parameters", () => {
    expect(makePayload("url", " https://example.com/ค้นหา?q=ชา&x=1#menu ").data).toBe(new URL("https://example.com/ค้นหา?q=ชา&x=1#menu").href);
  });
  it.each(["javascript:alert(1)", "data:text/html,test", "ftp://example.com", "example.com", "https://", "https://user:secret@example.com", "https://example.com/a b"])("rejects invalid website input: %s", input => {
    expect(makePayload("url", input).error).toBeTruthy();
  });
  it.each(["", "  ", "\n"])("rejects empty inputs", input => {
    expect(makePayload("text", input).error).toBeTruthy();
  });
  it("limits UTF-8 bytes, not character count", () => {
    expect(makePayload("text", "ก".repeat(266)).data).toBeDefined();
    expect(makePayload("text", "ก".repeat(267)).error).toBeTruthy();
  });
});
