import type { Metadata } from "next";
import "@fontsource-variable/noto-sans";
import "@fontsource-variable/noto-sans-thai";
import "@fontsource-variable/noto-sans-sc";
import "@/components/pdf/pdf-fonts.css";
import "./globals.css";
import "@/components/qr-decoration-picker.css";
import "@/components/ui/select.css";
import "@/components/member-studio.css";
import "@/components/pdf/pdf-page.css";
import { messages } from "@/i18n/messages";

export const metadata: Metadata = {
  title: messages.th.pageTitle,
  description: messages.th.description,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="th"><body>{children}</body></html>;
}
