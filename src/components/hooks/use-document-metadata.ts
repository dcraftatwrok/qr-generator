"use client";
import { useEffect } from "react";
import type { Locale } from "@/i18n/messages";
export function useDocumentMetadata(locale: Locale, title: string, description?: string) {
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = title;
    if (description !== undefined) document.querySelector('meta[name="description"]')?.setAttribute("content", description);
  }, [locale, title, description]);
}
