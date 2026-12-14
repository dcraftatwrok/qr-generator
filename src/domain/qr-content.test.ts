import { describe, expect, it } from "vitest";
import { contentKinds, isLinkKind, makeContentPayload } from "./qr-content";

describe("content payloads", () => {
  it("validates links for every file and page category", () => {
    expect(contentKinds).toHaveLength(23);
    for (const kind of contentKinds.filter(isLinkKind)) {
      expect(makeContentPayload(kind, { value: "https://example.com/shared?q=ชา" }).data).toBe(new URL("https://example.com/shared?q=ชา").href);
      for (const value of ["", "javascript:alert(1)", "https://u:p@example.com", "file:///private/file.pdf"]) expect(makeContentPayload(kind, { value }).error).toBeTruthy();
    }
  });
  it("escapes Wi-Fi delimiters and omits the password on open networks", () => {
    expect(makeContentPayload("wifi", { ssid: 'Cafe;"A\\B', password: "p:a;ss,word", hidden: "true" }).data).toBe('WIFI:T:WPA;S:Cafe\\;\\"A\\\\B;P:p\\:a\\;ss\\,word;H:true;;');
    expect(makeContentPayload("wifi", { ssid: "Guest", security: "nopass", password: "secret" }).data).toBe("WIFI:T:nopass;S:Guest;;");
    expect(makeContentPayload("wifi", { ssid: "A", password: "short" }).error).toBe("invalidWifi");
    expect(makeContentPayload("wifi", { ssid: "ก".repeat(11), security: "nopass" }).error).toBe("invalidWifi");
    expect(makeContentPayload("wifi", { ssid: "A", password: "12345678", security: "invalid" }).error).toBe("invalidWifi");
  });
  it("serializes vCard Unicode and escapes delimiters without permitting property injection", () => {
    const result = makeContentPayload("vcard", { firstName: "สมชาย", lastName: "A;B", company: "Tea, Co", phone: "+66 81 234 5678", email: "member@example.com" });
    expect(result.data).toContain("N:A\\;B;สมชาย;;;");
    expect(result.data).toContain("ORG:Tea\\, Co");
    expect(result.data).toContain("TEL;TYPE=CELL:+66812345678");
    expect(result.data?.startsWith("BEGIN:VCARD\r\nVERSION:3.0\r\n")).toBe(true);
    expect(makeContentPayload("vcard", { firstName: "Name\r\nURL:https://bad.example" }).error).toBe("invalidField");
    expect(makeContentPayload("vcard", { firstName: "Name", website: "javascript:alert(1)" }).error).toBe("urlFormat");
    const folded = makeContentPayload("vcard", { firstName: "ก".repeat(40) }).data!;
    expect(folded.split("\r\n").every(line => new TextEncoder().encode(line).length <= 75)).toBe(true);
  });
  it("builds draft email, SMS and WhatsApp URLs with encoded messages", () => {
    expect(makeContentPayload("email", { email: "a+b@example.com", subject: "Tea & milk", body: "Hello\n你好" }).data).toBe("mailto:a%2Bb@example.com?subject=Tea%20%26%20milk&body=Hello%0D%0A%E4%BD%A0%E5%A5%BD");
    expect(makeContentPayload("email", { email: "a@example.com?bcc=x" }).error).toBe("invalidEmail");
    expect(makeContentPayload("email", { email: "a@example.com", subject: "x\r\nBcc:y@example.com" }).error).toBe("invalidField");
    expect(makeContentPayload("sms", { phone: "+66 (81) 234-5678", body: "Hi & hello" }).data).toBe("sms:+66812345678?body=Hi%20%26%20hello");
    expect(makeContentPayload("whatsapp", { phone: "+66812345678", body: "สวัสดี" }).data).toBe(`https://wa.me/66812345678?text=${encodeURIComponent("สวัสดี")}`);
    expect(makeContentPayload("whatsapp", { phone: "0812345678" }).error).toBe("invalidPhone");
  });
  it("keeps the generated payload within the renderer byte limit", () => {
    expect(makeContentPayload("email", { email: "a@example.com", body: "ก".repeat(100) }).error).toBe("tooLong");
    expect(makeContentPayload("barcode", { value: " ชา 🍵\n123 " }).data).toBe(" ชา 🍵\n123 ");
    expect(makeContentPayload("email", { email: "a@example.com", body: "\ud800" }).error).toBe("invalidField");
    expect(makeContentPayload("vcard", {}).error).toBe("requiredFields");
  });
});
