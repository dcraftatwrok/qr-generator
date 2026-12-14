"use client";
import { Select } from "./ui/select";
import { Globe2 } from "lucide-react";
import { isLocale, localeNames, locales, messages, type Locale } from "@/i18n/messages";
export function LanguagePicker({ locale, onLocale }: { locale: Locale; onLocale: (locale: Locale) => void }) {
  return <div className="language-picker">
    <label htmlFor="language"><Globe2 size={16}/><span className="sr-only">{messages[locale].language}</span></label>
    <Select variant="language" id="language" value={locale} onChange={event => { if (isLocale(event.target.value)) onLocale(event.target.value); }}>
      {locales.map(value => <option key={value} value={value} lang={value}>{localeNames[value]}</option>)}
    </Select>
  </div>;
}
