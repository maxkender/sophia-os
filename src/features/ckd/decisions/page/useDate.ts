import * as React from "react";
import { useTranslation } from "react-i18next";

import { localeDate } from "@/locales/localeDate";

export function useDate() {
  const { i18n } = useTranslation();
  return React.useCallback(
    (iso: string | null | undefined, options: Intl.DateTimeFormatOptions = { day: "2-digit", month: "2-digit" }) => {
      if (!iso) return "";
      // Une date seule (« 2026-10-24 ») est une date de Paris : midi évite tout décalage.
      const d = iso.length === 10 ? new Date(`${iso}T12:00:00Z`) : new Date(iso);
      return new Intl.DateTimeFormat(localeDate(i18n.language), { timeZone: "Europe/Paris", ...options }).format(d);
    },
    [i18n.language],
  );
}
