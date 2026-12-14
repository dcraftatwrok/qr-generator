import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ session: vi.fn(), capability: vi.fn(), create: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/infrastructure/auth/server", () => ({ getCurrentSession: mocks.session, auth: { getSession: mocks.session } }));
vi.mock("@/infrastructure/library/url-settings", () => ({ supportsCustomURL: mocks.capability }));
vi.mock("@/infrastructure/library/repository", () => ({ qrRepository: { create: mocks.create } }));
import { GET } from "./route";
import { POST } from "../route";
import { defaultQRProperties } from "@/domain/qr-properties";
import { LibraryError } from "@/domain/qr-library";
const config = { kind: "url", values: { value: "https://example.com" }, color: "#172b36", shape: "square", size: 1024, frame: "none", frameColor: "#164c42", brand: "", caption: "" };
const request = (body: unknown, origin = "http://127.0.0.1:3000") => new Request("http://localhost:3000/api/library", {
  method: "POST", headers: { host: "127.0.0.1:3000", origin, "content-type": "application/json" }, body: JSON.stringify(body),
});
beforeEach(() => {
  vi.clearAllMocks(); mocks.session.mockResolvedValue({ data: { user: { id: "owner" } } }); mocks.capability.mockResolvedValue(true);
  mocks.create.mockImplementation(async (owner, details) => ({ owner, ...details }));
});
it("requires a session for capability reads and never caches the result", async () => {
  const response = await GET(new Request("http://localhost/api/library/url-settings"));
  expect(await response.json()).toEqual({ supportsCustomURL: true });
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  mocks.capability.mockClear(); mocks.session.mockResolvedValue({ data: null });
  expect((await GET(new Request("http://localhost/api/library/url-settings"))).status).toBe(401);
  expect(mocks.capability).not.toHaveBeenCalled();
});
it("validates suffixes on the server and derives ownership from the session", async () => {
  const properties = { ...defaultQRProperties(), url: { automatic: false, slug: "my-menu" } };
  const body = { name: "Menu", config: { ...config, properties, redirect: "https://evil.test" } };
  expect((await POST(request(body))).status).toBe(201);
  expect(mocks.create.mock.calls[0][0]).toBe("owner");
  expect(mocks.create.mock.calls[0][1].config.redirect).toBeUndefined();
  expect((await POST(request({ ...body, owner: "other" }))).status).toBe(400);
  expect((await POST(request(body, "https://evil.test"))).status).toBe(403);
  for (const slug of ["", "../x", "abc?x=1", "a".repeat(65)]) expect((await POST(request({ ...body, config: { ...config, properties: { ...properties, url: { automatic: false, slug } } } }))).status).toBe(400);
  expect(mocks.create).toHaveBeenCalledOnce();
});
it("returns safe actionable errors for duplicate, locked and not-yet-supported URLs", async () => {
  for (const [code, status] of [["urlTaken", 409], ["urlLocked", 409], ["urlSetupRequired", 503]] as const) {
    mocks.create.mockRejectedValue(new LibraryError(code));
    const response = await POST(request({ name: "Menu", config }));
    expect(response.status).toBe(status); expect(await response.json()).toEqual({ code });
  }
});
