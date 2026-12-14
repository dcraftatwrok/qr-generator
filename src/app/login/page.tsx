import { oauthCallbackError } from "@/infrastructure/auth/errors";
import { parseContentKind } from "@/domain/qr-access";
import { AuthScreen } from "@/components/auth-screen";
import { isLocale } from "@/i18n/messages";
import { authConfigured } from "@/infrastructure/auth/server";
export default async function Login({ searchParams }: { searchParams: Promise<{ lang?: string; type?: string; error?: string | string[] }> }) {
  const { lang, type, error } = await searchParams;
  return <AuthScreen initialError={oauthCallbackError(error)} mode="login" initialLocale={lang && isLocale(lang) ? lang : "th"} configured={authConfigured} returnKind={parseContentKind(type)}/>;
}
