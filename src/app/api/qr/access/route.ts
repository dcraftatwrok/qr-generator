import { auth, getCurrentSession } from "@/infrastructure/auth/server";
export const dynamic = "force-dynamic";
export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  try {
    const allowed = Boolean(auth && (await getCurrentSession()).data?.user);
    return Response.json({ allowed }, { status: allowed ? 200 : 401, headers });
  } catch { return Response.json({ allowed: false }, { status: 503, headers }); }
}
