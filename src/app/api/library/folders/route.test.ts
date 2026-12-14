import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ session: vi.fn(), list: vi.fn(), create: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/infrastructure/auth/server", () => ({ getCurrentSession: mocks.session, auth: { getSession: mocks.session } }));
vi.mock("@/infrastructure/library/repository", () => ({ qrRepository: { listFolders: mocks.list, createFolder: mocks.create } }));
import { GET, POST } from "./route";
const parentId = "11111111-1111-1111-1111-111111111111";
const request = (body: unknown, headers: Record<string,string> = {}) => new Request("http://localhost:3000/api/library/folders", {
  method: "POST", headers: { host: "127.0.0.1:3000", origin: "http://127.0.0.1:3000", "content-type": "application/json", ...headers }, body: JSON.stringify(body),
});
beforeEach(() => {
  vi.clearAllMocks();
  mocks.session.mockResolvedValue({ data: { user: { id: "authenticated-owner" } } });
  mocks.list.mockResolvedValue({ folders: [], supportsHierarchy: true });
  mocks.create.mockImplementation(async (_owner, input) => ({ ...input, id: parentId }));
});
describe("folder API trust boundary", () => {
  it("lists only the authenticated owner and never caches folder responses", async () => {
    const response = await GET(new Request("http://localhost:3000/api/library/folders?owner=other"));
    expect(response.status).toBe(200);
    expect(mocks.list).toHaveBeenCalledWith("authenticated-owner");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });
  it("validates and normalizes the input before passing to the repository", async () => {
    const response = await POST(request({ name: " 店舗 ", parentId }));
    expect(response.status).toBe(201);
    expect(mocks.create).toHaveBeenCalledWith("authenticated-owner", { name: "店舗", parentId });
  });
  it("rejects unauthenticated reads and writes before database access", async () => {
    mocks.session.mockResolvedValue({ data: null });
    expect((await GET(new Request("http://localhost:3000/api/library/folders"))).status).toBe(401);
    expect((await POST(request({ name: "Folder" }))).status).toBe(401);
    expect(mocks.list).not.toHaveBeenCalled(); expect(mocks.create).not.toHaveBeenCalled();
  });
  it("rejects cross-origin writes", async () => {
    expect((await POST(request({ name: "Folder" }, { origin: "https://other.test" }))).status).toBe(403);
    expect((await POST(request({ name: "Folder" }, { "sec-fetch-site": "cross-site" }))).status).toBe(403);
    expect(mocks.session).not.toHaveBeenCalled(); expect(mocks.create).not.toHaveBeenCalled();
  });
  it("rejects ownership overrides, invalid parent and oversized requests", async () => {
    expect((await POST(request({ name: "Folder", owner_id: "other" }))).status).toBe(400);
    expect((await POST(request({ name: "Folder", parentId: "unknown" }))).status).toBe(400);
    expect((await POST(request({ name: "x".repeat(17000) }))).status).toBe(413);
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
