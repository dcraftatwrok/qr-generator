import "server-only";
import { mkdir, open, readFile, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import type { EmailDeliveryLedger } from "@/application/auth-email-delivery";
export function createEmailDeliveryLedger(root: string): EmailDeliveryLedger {
  const path = (id: string) => join(root, createHash("sha256").update(id).digest("hex") + ".json");
  return {
    async claim(id, digest) {
      await mkdir(root, { recursive: true, mode: 0o700 });
      // Old replay requests are rejected by signature freshness before reaching here.
      for (const name of await readdir(root)) {
        if (!/^[a-f0-9]{64}\.json$/.test(name)) continue;
        const file = join(root, name);
        try { if ((await stat(file)).mtimeMs < Date.now() - 86_400_000) await rm(file, { force: true }); } catch { /* concurrent cleanup */ }
      }
      try {
        const file = await open(path(id), "wx", 0o600);
        try { await file.writeFile(JSON.stringify({ digest, state: "pending" })); } finally { await file.close(); }
        return "new";
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
        try {
          const value = JSON.parse(await readFile(path(id), "utf8"));
          return value.digest !== digest ? "conflict" : value.state === "sent" ? "sent" : "pending";
        } catch { return "pending"; }
      }
    },
    async sent(id, digest) {
      const temp = path(id) + "." + randomUUID();
      await writeFile(temp, JSON.stringify({ digest, state: "sent" }), { mode: 0o600 });
      await rename(temp, path(id));
    },
  };
}
