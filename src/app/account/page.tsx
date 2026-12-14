import { redirect } from "next/navigation";
import { auth, getCurrentSession } from "@/infrastructure/auth/server";
import { AccountScreen } from "@/components/account-screen";
import { isLocale } from "@/i18n/messages";
import { oauthCallbackError } from "@/infrastructure/auth/errors";
export const dynamic = "force-dynamic";
export default async function Account({ searchParams }: { searchParams: Promise<{ lang?: string; error?: string | string[] }> }) {
  const session = auth ? (await getCurrentSession()).data : null;
  if (!session?.user) redirect("/login");
  const { lang, error } = await searchParams;
  let googleLinked: boolean | null = null;
  try {
    const accounts = await auth!.listAccounts();
    if (!accounts.error && Array.isArray(accounts.data)) googleLinked = accounts.data.some(account => account.providerId === "google");
  } catch { /* Unknown status must not be presented as disconnected. */ }
  return <AccountScreen email={session.user.email} verified={session.user.emailVerified} initialLocale={lang && isLocale(lang) ? lang : "th"} googleLinked={googleLinked} initialError={oauthCallbackError(error)}/>;
}
