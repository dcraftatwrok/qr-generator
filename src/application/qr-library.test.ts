import { expect, it, vi } from "vitest";
import { copyQR, type QRRepository } from "./qr-library";
import { defaultQRProperties } from "@/domain/qr-properties";
it("copies a custom URL as a fresh automatic dynamic link while retaining password protection", async () => {
  const properties = { ...defaultQRProperties(), url: { automatic: false, slug: "original-menu" }, passwordEnabled: true };
  const source = { id: "original", name: "Menu", note: "", tags: [], folderId: null, favorite: false,
    config: { redirect: "http://localhost/r/original-menu", properties, kind: "url", values: { value: "https://example.com" }, color: "#172b36", shape: "square", size: 1024, frame: "none", frameColor: "#164c42", brand: "", caption: "" } };
  const repo = { get: vi.fn().mockResolvedValue(source), create: vi.fn() };
  await copyQR(repo as unknown as QRRepository, "owner", "original", "Copy");
  expect(repo.get).toHaveBeenCalledWith("owner", "original");
  const [owner, details, password, copyFrom] = repo.create.mock.calls[0];
  expect(owner).toBe("owner"); expect(copyFrom).toBe("original"); expect(password).toBeUndefined();
  expect(details.config.properties.url).toEqual({ automatic: true, slug: "" });
  expect(details.config.properties.passwordEnabled).toBe(true);
  expect(details.config.mode).toBe("dynamic"); expect(details.config.redirect).toBeUndefined();
  expect(source.config.properties.url.slug).toBe("original-menu");
});
