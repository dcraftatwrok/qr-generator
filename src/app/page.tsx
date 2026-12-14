import { publicOrigin } from "@/infrastructure/library/public-origin";
import { QRStudio } from "@/components/qr-studio";
import { auth, getCurrentSession } from "@/infrastructure/auth/server";
import { parseContentKind } from "@/domain/qr-access";
import { isLocale } from "@/i18n/messages";
export const dynamic = "force-dynamic";
export default async function Home({ searchParams }: { searchParams: Promise<{ type?: string; lang?: string; resume?: string }> }) {
  const query = await searchParams;
  let signedIn = false;
  // QR creation remains available during an auth-service outage.
  try { signedIn = Boolean(auth && (await getCurrentSession()).data?.user); } catch { /* Signed out UI. */ }
  return <QRStudio publicDomain={publicOrigin().host} publicURLOrigin={publicOrigin().origin} signedIn={signedIn} requestedKind={parseContentKind(query.type)} initialLocale={query.lang && isLocale(query.lang) ? query.lang : "th"} resume={query.resume === "1"}/>;
}
