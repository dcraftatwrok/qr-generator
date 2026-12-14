import { AuthScreen } from "@/components/auth-screen";
import { authConfigured } from "@/infrastructure/auth/server";
import { isLocale } from "@/i18n/messages";
import { parseContentKind } from "@/domain/qr-access";
export default async function ForgotPassword({ searchParams }: { searchParams: Promise<{ lang?: string; type?: string }> }) {
  const { lang, type } = await searchParams;
  return <AuthScreen mode="recover" initialLocale={lang && isLocale(lang) ? lang : "th"} configured={authConfigured} emailConfigured={authConfigured && process.env.AUTH_EMAIL_FLOW_ENABLED === "true"} returnKind={parseContentKind(type)}/>;
}
