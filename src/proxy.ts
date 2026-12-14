import { auth } from "@/infrastructure/auth/server";
import { NextResponse } from "next/server";

// Without configuration, public UI still loads; /account checks its session on the server.
// Once configured, the SDK owns the OAuth callback and authentication middleware.
export default auth?.middleware({ loginUrl: "/login", publicRoutes: ["/", "/login", "/register", "/forgot-password", "/api/account/email", "/api/webhooks/neon-auth", "/brand", "/api/qr/access", "/api/library", "/r", "/p"] }) ?? (() => NextResponse.next());
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
