import { describe, expect, it } from "vitest";
import { contentKinds } from "./qr-content";
import { canUseKind, parseContentKind, studioReturnPath } from "./qr-access";
describe("QR membership access", () => {
  it("allows only website and text for guests", () => {
    expect(contentKinds.filter(kind => canUseKind(kind, false))).toEqual(["url", "text"]);
    expect(contentKinds.every(kind => canUseKind(kind, true))).toBe(true);
  });
  it("allowlists return types instead of accepting arbitrary redirect URLs", () => {
    for (const value of ["https://evil.example", "//evil.example", "javascript:alert(1)", "pdf&next=bad", ["pdf"], undefined]) expect(parseContentKind(value)).toBeUndefined();
    expect(parseContentKind("pdf")).toBe("pdf");
    expect(studioReturnPath("pdf", "en")).toBe("/?type=pdf&lang=en&resume=1");
    expect(studioReturnPath("pdf", "th&next=https://evil.example")).toBe("/?type=pdf&lang=th&resume=1");
  });
});
