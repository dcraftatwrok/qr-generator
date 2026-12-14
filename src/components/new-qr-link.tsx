import type { ComponentProps } from "react";
import type { Locale } from "@/i18n/messages";

// Starting a new QR must discard the previous editor, including pending work.
// A document navigation also avoids restoring a cached editor from other routes.
export function NewQRLink({ locale, ...props }: Omit<ComponentProps<"a">, "href"> & { locale: Locale }) {
  return <a {...props} href={`/?lang=${locale}`}/>;
}
