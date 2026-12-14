import { oauthCallbackError } from "@/infrastructure/auth/errors";
import { parseContentKind } from "@/domain/qr-access";
import { AuthScreen } from "@/components/auth-screen";
import { isLocale } from "@/i18n/messages";
import { authConfigured } from "@/infrastructure/auth/server";
export default async function Register({ searchParams }: { searchParams: Promise<{ lang?: string; type?: string; error?: string | string[] }> }) {
  const { lang, type, error } = await searchParams;
  return <AuthScreen initialError={oauthCallbackError(error)} mode="register" initialLocale={lang && isLocale(lang) ? lang : "th"} configured={authConfigured} emailConfigured={authConfigured && process.env.AUTH_EMAIL_FLOW_ENABLED === "true"} returnKind={parseContentKind(type)}/>;
}
