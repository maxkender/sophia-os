import { useTranslation } from "react-i18next";

import { dollars } from "@/features/paie/logique";

import type { LigneListePaie } from "./api";
import { actionAffichee } from "./logique";

/** Le texte du badge : « Payer moins 2 $ », « À vérifier »… */
export function useTexteAction() {
  const { t, i18n } = useTranslation();
  const langue = i18n.resolvedLanguage ?? "fr";
  return (l: LigneListePaie) => {
    const a = actionAffichee(l);
    return a === "payer_moins" ? t("paie.liste.actions.payer_moins", { retenue: dollars(l.retenue, langue) }) : t(`paie.liste.actions.${a}`);
  };
}
