import { expect, it } from "vitest";
import { defaultQRURL, isPublicQRId, validateQRURL } from "./qr-url";
import { defaultQRProperties, requiresDynamic, validateQRProperties } from "./qr-properties";
it("keeps legacy and automatic settings valid without a URI, discarding inactive suffixes", () => {
  expect(validateQRURL(undefined)).toEqual(defaultQRURL());
  expect(validateQRURL({ automatic: true, slug: "" })).toEqual(defaultQRURL());
  expect(validateQRURL({ automatic: true, slug: "invalid/ignored" })).toEqual(defaultQRURL());
  const { url: _url, ...legacy } = defaultQRProperties();
  expect(validateQRProperties(legacy).url).toEqual(defaultQRURL());
  expect(requiresDynamic(defaultQRProperties())).toBe(false);
});
it("bounds custom suffixes and rejects path traversal, query strings, Unicode and injected fields", () => {
  for (const slug of ["my-menu", "123", "a".repeat(64)]) {
    expect(validateQRURL({ automatic: false, slug }).slug).toBe(slug);
    expect(isPublicQRId(slug)).toBe(true);
  }
  for (const slug of ["", "ab", "a".repeat(65), "-menu", "menu-", "../foo", "a/b", "a%2fb", "abc?x=1", "abc#x", "ABC", "ไทย", "a b", "<script>", "a\nb", "abc\n", "abc\r"]) {
    expect(() => validateQRURL({ automatic: false, slug })).toThrow();
  }
  for (const value of [null, [], { automatic: "true", slug: "" }, { automatic: false, slug: "abc", owner: "other" }]) expect(() => validateQRURL(value)).toThrow();
  expect(requiresDynamic({ ...defaultQRProperties(), url: { automatic: false, slug: "abc" } })).toBe(true);
  expect(isPublicQRId("ABCD1234-1234-1234-1234-ABCDEF123456")).toBe(true);
});
