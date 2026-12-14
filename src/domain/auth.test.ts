import { describe, expect, it } from "vitest";
import { validateCredentials } from "./auth";

describe("credential validation", () => {
  it("accepts passphrases and Unicode without trimming passwords", () => {
    expect(validateCredentials("register", " member@example.com ", "ภาษาไทย long passphrase 🔐")).toBeNull();
    expect(validateCredentials("register", "member@example.com", " a long phrase ")).toBeNull();
  });
  it("rejects malformed or oversized emails", () => {
    for (const email of ["", "not-an-email", "a b@example.com", "a@@example.com", "x".repeat(250) + "@example.com"]) {
      expect(validateCredentials("register", email, "a long passphrase")).toBe("email");
    }
  });
  it("enforces sign-up length without blocking existing shorter-password logins", () => {
    expect(validateCredentials("register", "m@example.com", "a".repeat(7))).toBe("passwordLength");
    expect(validateCredentials("register", "m@example.com", "a".repeat(8))).toBeNull();
    expect(validateCredentials("register", "m@example.com", "a".repeat(128))).toBeNull();
    expect(validateCredentials("register", "m@example.com", "a".repeat(129))).toBe("passwordLength");
    expect(validateCredentials("login", "m@example.com", "a".repeat(129))).toBe("passwordLength");
    expect(validateCredentials("login", "m@example.com", "existing-pass")).toBeNull();
    expect(validateCredentials("login", "m@example.com", "")).toBe("passwordRequired");
  });
});
