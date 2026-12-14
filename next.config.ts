import type { NextConfig } from "next";
const config: NextConfig = {
  // Isolated live-auth test server; never shares dev build output with the user's app.
  distDir: process.env.QR_AUTH_TEST_SERVER === "1" ? ".next-auth-test" : ".next",
  poweredByHeader: false,
  turbopack: { root: process.cwd() },
  async headers() {
    return [{ source: "/p/:path*", headers: [
      { key: "Referrer-Policy", value: "no-referrer" },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Cache-Control", value: "private, no-store, max-age=0" },
    ] }];
  },
};
export default config;
